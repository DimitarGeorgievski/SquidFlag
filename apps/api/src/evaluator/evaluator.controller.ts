import {
  Controller,
  Post,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Headers,
  Res,
} from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { EvaluatorService } from './evaluator.service';
import {
  batchEvaluationRequestSchema,
  evaluationRequestSchema,
  type EvaluationResult,
} from '@squidflag/contracts';
import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiHeader,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiTooManyRequestsResponse,
  ApiServiceUnavailableResponse,
  ApiBody,
  SchemaObject,
} from '@nestjs/swagger';

const MAX_CONTEXT_KEYS = 20;
const MAX_CONTEXT_SIZE_BYTES = 5 * 1024;

const evaluationResultSchema: SchemaObject = {
  type: 'object',
  required: ['value', 'reason'],
  properties: {
    value: {
      type: 'boolean',
      example: true,
    },
    reason: {
      type: 'string',
      enum: ['rule-match', 'default-value', 'disabled'],
      example: 'rule-match',
    },
    ruleId: {
      type: 'string',
      example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
    },
  },
} as const;

const rateLimitHeaders = {
  limit: {
    description: 'Maximum number of requests allowed per minute.',
    schema: {
      type: 'integer',
      example: 100,
    },
  },
  remaining: {
    description: 'Number of requests remaining in the current window.',
    schema: {
      type: 'integer',
      example: 99,
    },
  },
  reset: {
    description: 'Unix timestamp when the rate limit window resets.',
    schema: {
      type: 'integer',
      example: 1798473600,
    },
  },
} as const;

function validateContext(
  context: unknown,
): asserts context is Record<string, unknown> {
  if (typeof context !== 'object' || context === null) {
    throw new BadRequestException('Context must be an object');
  }

  if (Object.keys(context).length > MAX_CONTEXT_KEYS) {
    throw new BadRequestException(
      `Context must not exceed ${MAX_CONTEXT_KEYS} keys`,
    );
  }

  const serialized = JSON.stringify(context);

  if (serialized.length > MAX_CONTEXT_SIZE_BYTES) {
    throw new BadRequestException(
      `Context serialized size must not exceed ${MAX_CONTEXT_SIZE_BYTES} bytes`,
    );
  }
}

function badRequest(code: string, message: string): never {
  throw new BadRequestException({ message, code });
}

@ApiTags('evaluation')
@Controller('v1')
export class EvaluatorController {
  constructor(private readonly evaluatorService: EvaluatorService) {}

  @Post('evaluate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evaluate a feature flag',
    description:
      'Evaluates a single feature flag for the supplied context using an authenticated SDK key.',
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment UUID (version 7).',
    required: true,
    schema: {
      type: 'string',
      format: 'uuid',
      example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
    },
  })
  @ApiHeader({
    name: 'Authorization',
    description: 'SDK key credentials in the format: SdkKey <keyId>:<secret>',
    required: true,
    example: 'SdkKey sk_0123456789abcdef0123456789abcdef:your-secret',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['flagKey'],
      additionalProperties: false,
      properties: {
        flagKey: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'new-checkout',
        },
        context: {
          type: 'object',
          additionalProperties: true,
          example: {
            userId: 'user-123',
            plan: 'premium',
            country: 'MK',
          },
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature flag evaluation result.',
    schema: evaluationResultSchema,
    headers: {
      'X-RateLimit-Limit': rateLimitHeaders.limit,
      'X-RateLimit-Remaining': rateLimitHeaders.remaining,
      'X-RateLimit-Reset': rateLimitHeaders.reset,
    },
  })
  @ApiBadRequestResponse({
    description:
      'Invalid request body, missing environment ID, or context exceeds the allowed limits.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid, expired, or revoked SDK key.',
  })
  @ApiForbiddenResponse({
    description: 'SDK key scope does not match environment ownership.',
  })
  @ApiNotFoundResponse({
    description: 'No active snapshot exists for the requested environment.',
  })
  @ApiTooManyRequestsResponse({
    description: 'SDK key rate limit exceeded.',
    headers: {
      'X-RateLimit-Limit': rateLimitHeaders.limit,
      'X-RateLimit-Remaining': rateLimitHeaders.remaining,
      'X-RateLimit-Reset': rateLimitHeaders.reset,
    },
  })
  @ApiServiceUnavailableResponse({
    description:
      'Authentication infrastructure or rate-limit configuration is unavailable.',
  })
  async evaluate(
    @Body() body: unknown,
    @Query('envId') envId: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) res: FastifyReply,
  ): Promise<EvaluationResult> {
    const parsedBody = evaluationRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      badRequest('INVALID_REQUEST', 'Invalid request body');
    }

    if (!envId || envId.trim() === '') {
      badRequest('INVALID_REQUEST', 'Environment ID is required');
    }

    const data = parsedBody.data;
    validateContext(data.context);

    const { evaluationResult, rateLimitInfo } =
      await this.evaluatorService.evaluateAuthenticated(
        data.flagKey,
        data.context,
        envId,
        authorization,
      );

    res.header('X-RateLimit-Limit', String(rateLimitInfo.limit));
    res.header('X-RateLimit-Remaining', String(rateLimitInfo.remaining));
    res.header('X-RateLimit-Reset', String(rateLimitInfo.resetAt));

    return evaluationResult;
  }

  @Post('batch-evaluate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Batch evaluate feature flags',
    description:
      'Evaluates multiple feature flags for the same context in a single request. A maximum of 50 flag keys is allowed.',
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment UUID (version 7).',
    required: true,
    schema: {
      type: 'string',
      format: 'uuid',
      example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
    },
  })
  @ApiHeader({
    name: 'Authorization',
    description: 'SDK key credentials in the format: SdkKey <keyId>:<secret>',
    required: true,
    example: 'SdkKey sk_0123456789abcdef0123456789abcdef:your-secret',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['flagKeys'],
      additionalProperties: false,
      properties: {
        flagKeys: {
          type: 'array',
          minItems: 1,
          maxItems: 50,
          items: {
            type: 'string',
            maxLength: 63,
            pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          },
          example: ['new-checkout', 'dark-mode', 'beta-dashboard'],
        },
        context: {
          type: 'object',
          additionalProperties: true,
          example: {
            userId: 'user-123',
            plan: 'premium',
            country: 'MK',
          },
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Batch feature flag evaluation results.',
    schema: {
      type: 'object',
      required: ['results'],
      properties: {
        results: {
          type: 'object',
          additionalProperties: evaluationResultSchema,
          example: {
            'new-checkout': {
              value: true,
              reason: 'rule-match',
              ruleId: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
            },
            'dark-mode': {
              value: false,
              reason: 'default-value',
            },
          },
        },
      },
    },
    headers: {
      'X-RateLimit-Limit': rateLimitHeaders.limit,
      'X-RateLimit-Remaining': rateLimitHeaders.remaining,
      'X-RateLimit-Reset': rateLimitHeaders.reset,
    },
  })
  @ApiBadRequestResponse({
    description:
      'Invalid request body, missing environment ID, or unknown flag keys.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid, expired, or revoked SDK key.',
  })
  @ApiForbiddenResponse({
    description: 'SDK key scope does not match environment ownership.',
  })
  @ApiNotFoundResponse({
    description: 'No active snapshot exists for the requested environment.',
  })
  @ApiTooManyRequestsResponse({
    description: 'SDK key rate limit exceeded.',
    headers: {
      'X-RateLimit-Limit': rateLimitHeaders.limit,
      'X-RateLimit-Remaining': rateLimitHeaders.remaining,
      'X-RateLimit-Reset': rateLimitHeaders.reset,
    },
  })
  @ApiServiceUnavailableResponse({
    description:
      'Authentication infrastructure or rate-limit configuration is unavailable.',
  })
  async batchEvaluate(
    @Body() body: unknown,
    @Query('envId') envId: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const parsed = batchEvaluationRequestSchema.safeParse(body);

    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    if (!envId) {
      throw new BadRequestException('Missing environment ID');
    }

    const { results, rateLimitInfo } =
      await this.evaluatorService.batchEvaluateAuthenticated(
        parsed.data.flagKeys,
        parsed.data.context,
        envId,
        authorization,
      );

    reply.header('X-RateLimit-Limit', rateLimitInfo.limit);
    reply.header('X-RateLimit-Remaining', rateLimitInfo.remaining);
    reply.header('X-RateLimit-Reset', rateLimitInfo.resetAt);

    return { results };
  }
}
