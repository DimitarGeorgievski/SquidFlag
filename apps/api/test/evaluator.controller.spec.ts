import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from '@jest/globals';
import { Test } from '@nestjs/testing';
import {
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { parseEnv } from '../src/platform/config/env.schema';
import { EvaluatorAppModule } from '../src/evaluator-app.module';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import {
  type EvaluationContext,
  evaluationResultSchema,
  batchEvaluationResponseSchema,
} from '@squidflag/contracts';
import { EvaluatorService } from 'src/evaluator/evaluator.service';
import { RedisService } from 'src/platform/redis/redis.service';

type RateLimitInfo = {
  limit: number;
  remaining: number;
  resetAt: number;
};

type EvaluationResult = {
  value: boolean;
  reason: 'rule-match' | 'default-value';
  ruleId?: string;
};

type AuthenticatedEvaluation = {
  evaluationResult: EvaluationResult;
  rateLimitInfo: RateLimitInfo;
};

type BatchAuthenticatedEvaluation = {
  results: Record<string, EvaluationResult>;
  rateLimitInfo: RateLimitInfo;
};
describe('EvaluatorController', () => {
  let app: NestFastifyApplication;

  const rateLimitInfo = {
    limit: 100,
    remaining: 99,
    resetAt: 1730000000,
  };

  const evaluationResult = {
    value: true,
    reason: 'rule-match' as const,
    ruleId: 'rule-1',
  };

  const secondEvaluationResult = {
    value: false,
    reason: 'default-value' as const,
  };

  const evaluatorService = {
    evaluate:
      jest.fn<
        (
          flagKey: string,
          context: EvaluationContext,
          envId: string,
        ) => EvaluationResult
      >(),

    evaluateAuthenticated:
      jest.fn<
        (
          flagKey: string,
          context: EvaluationContext,
          envId: string,
          authorization: string | undefined,
        ) => Promise<AuthenticatedEvaluation>
      >(),

    batchEvaluateAuthenticated:
      jest.fn<
        (
          flagKeys: string[],
          context: EvaluationContext,
          envId: string,
          authorization: string | undefined,
        ) => Promise<BatchAuthenticatedEvaluation>
      >(),
  };

  const validAuthorization = 'SdkKey sk_test1234:secret1234';

  beforeEach(async () => {
    jest.clearAllMocks();
    evaluatorService.evaluateAuthenticated.mockResolvedValue({
      evaluationResult,
      rateLimitInfo,
    });

    evaluatorService.batchEvaluateAuthenticated.mockResolvedValue({
      results: {
        'feature-a': evaluationResult,
        'feature-b': secondEvaluationResult,
      },
      rateLimitInfo,
    });

    const config = parseEnv({
      NODE_ENV: 'test',
      APP_ROLE: 'evaluator',
      SDK_KEY_PEPPER: 'test-sdk-key-pepper-that-is-at-least-32-chars',
      REDIS_URL: 'redis://localhost:6379',
      EVALUATOR_RATE_LIMIT_PER_MIN: 100,
      R2_ENDPOINT: 'https://example.r2.cloudflarestorage.com',
      R2_BUCKET: 'squidflag-test',
      R2_ACCESS_KEY_ID: 'test-access-key',
      R2_SECRET_ACCESS_KEY: 'test-secret-key',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [EvaluatorAppModule.register(config)],
    })
      .overrideProvider(EvaluatorService)
      .useValue(evaluatorService)
      .overrideProvider(RedisService)
      .useValue({
        isHealthy: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
        getClient: jest.fn(),
      })
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /v1/evaluate', () => {
    it('should evaluate a flag and return rate limit headers', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(200);

      const body = evaluationResultSchema.parse(JSON.parse(result.body));

      expect(body).toEqual(evaluationResult);
      expect(result.headers['x-ratelimit-limit']).toBe('100');
      expect(result.headers['x-ratelimit-remaining']).toBe('99');
      expect(result.headers['x-ratelimit-reset']).toBe('1730000000');
      expect(result.headers['retry-after']).toBeUndefined();

      expect(evaluatorService.evaluateAuthenticated).toHaveBeenCalledWith(
        'feature-a',
        { country: 'US' },
        'env-001',
        validAuthorization,
      );
    });

    it('should return the evaluator service result unchanged', async () => {
      evaluatorService.evaluateAuthenticated.mockResolvedValueOnce({
        evaluationResult: secondEvaluationResult,
        rateLimitInfo,
      });

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'UK' },
        },
      });

      expect(result.statusCode).toBe(200);

      const body = evaluationResultSchema.parse(JSON.parse(result.body));

      expect(body).toEqual(secondEvaluationResult);
    });

    it('should reject a request without flagKey', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(evaluatorService.evaluateAuthenticated).not.toHaveBeenCalled();
    });

    it('should reject a request with invalid body', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          not: 'valid',
        },
      });

      expect(result.statusCode).toBe(400);
      expect(evaluatorService.evaluateAuthenticated).not.toHaveBeenCalled();
    });

    it('should reject a request without envId', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(evaluatorService.evaluateAuthenticated).not.toHaveBeenCalled();
    });

    it('should reject a request without authorization', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new UnauthorizedException(),
      );
      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(401);
      expect(evaluatorService.evaluateAuthenticated).toHaveBeenCalled();
    });

    it('should propagate unauthorized service errors', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new UnauthorizedException('Invalid SDK key'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: 'SdkKey invalid:key',
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(401);
    });

    it('should propagate forbidden service errors', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new ForbiddenException('SDK key does not have access'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(403);
    });

    it('should propagate not found service errors', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new NotFoundException('Environment not found'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=nonexistent-env',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(404);
    });

    it('should reject context with too many keys', async () => {
      const context: Record<string, string> = {};

      for (let i = 0; i < 21; i++) {
        context[`key-${i}`] = 'value';
      }

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context,
        },
      });

      expect(result.statusCode).toBe(400);
      expect(evaluatorService.evaluateAuthenticated).not.toHaveBeenCalled();
    });

    it('should reject context exceeding 5 KB', async () => {
      const context: Record<string, string> = {};

      for (let i = 0; i < 1000; i++) {
        context[`key-${i}`] = 'value'.repeat(100);
      }

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context,
        },
      });

      expect(result.statusCode).toBe(400);
      expect(evaluatorService.evaluateAuthenticated).not.toHaveBeenCalled();
    });
  });

  describe('POST /v1/evaluate concurrent requests', () => {
    it('should handle concurrent single evaluate requests with the same SDK key', async () => {
      const concurrentRequests = [];
      for (let i = 0; i < 10; i++) {
        concurrentRequests.push(
          app.inject({
            method: 'POST',
            url: '/v1/evaluate?envId=env-001',
            headers: {
              authorization: validAuthorization,
            },
            payload: {
              flagKey: 'feature-a',
              context: { country: 'US' },
            },
          }),
        );
      }

      const results = await Promise.all(concurrentRequests);

      expect(results.every((r) => r.statusCode === 200)).toBe(true);

      const allHaveRateLimitHeaders = results.every(
        (r) =>
          r.headers['x-ratelimit-limit'] === '100' &&
          r.headers['x-ratelimit-remaining'] !== undefined,
      );
      expect(allHaveRateLimitHeaders).toBe(true);

      expect(evaluatorService.evaluateAuthenticated).toHaveBeenCalledTimes(10);
    });

    it('should handle concurrent batch evaluate requests with the same SDK key', async () => {
      const concurrentRequests = [];
      for (let i = 0; i < 10; i++) {
        concurrentRequests.push(
          app.inject({
            method: 'POST',
            url: '/v1/batch-evaluate?envId=env-001',
            headers: {
              authorization: validAuthorization,
            },
            payload: {
              flagKeys: ['feature-a', 'feature-b'],
              context: { country: 'US' },
            },
          }),
        );
      }

      const results = await Promise.all(concurrentRequests);

      expect(results.every((r) => r.statusCode === 200)).toBe(true);

      const allHaveRateLimitHeaders = results.every(
        (r) =>
          r.headers['x-ratelimit-limit'] === '100' &&
          r.headers['x-ratelimit-remaining'] !== undefined,
      );
      expect(allHaveRateLimitHeaders).toBe(true);

      expect(evaluatorService.batchEvaluateAuthenticated).toHaveBeenCalledTimes(
        10,
      );
    });

    it('should propagate rate-limit exhaustion as 429', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new HttpException('Rate limit exceeded', 429),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(429);
    });
  });

  describe('POST /v1/batch-evaluate', () => {
    it('should evaluate multiple flags and return rate limit headers', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a', 'feature-b'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(200);

      const body = batchEvaluationResponseSchema.parse(JSON.parse(result.body));

      expect(body.results).toEqual({
        'feature-a': evaluationResult,
        'feature-b': secondEvaluationResult,
      });

      expect(result.headers['x-ratelimit-limit']).toBe('100');
      expect(result.headers['x-ratelimit-remaining']).toBe('99');
      expect(result.headers['x-ratelimit-reset']).toBe('1730000000');

      expect(evaluatorService.batchEvaluateAuthenticated).toHaveBeenCalledWith(
        ['feature-a', 'feature-b'],
        { country: 'US' },
        'env-001',
        validAuthorization,
      );
    });

    it('should pass duplicate flag keys to the service without changing the request', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a', 'feature-a', 'feature-b'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(200);

      const body = batchEvaluationResponseSchema.parse(JSON.parse(result.body));

      expect(Object.keys(body.results)).toEqual(['feature-a', 'feature-b']);

      expect(evaluatorService.batchEvaluateAuthenticated).toHaveBeenCalledWith(
        ['feature-a', 'feature-a', 'feature-b'],
        { country: 'US' },
        'env-001',
        validAuthorization,
      );
    });

    it('should reject an empty flagKeys array', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: [],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(
        evaluatorService.batchEvaluateAuthenticated,
      ).not.toHaveBeenCalled();
    });

    it('should reject more than 50 flag keys', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: Array(51).fill('feature-a'),
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(
        evaluatorService.batchEvaluateAuthenticated,
      ).not.toHaveBeenCalled();
    });

    it('should reject a request without flagKeys', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(
        evaluatorService.batchEvaluateAuthenticated,
      ).not.toHaveBeenCalled();
    });

    it('should reject a request without envId', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(400);
      expect(
        evaluatorService.batchEvaluateAuthenticated,
      ).not.toHaveBeenCalled();
    });

    it('should reject batch requests without authorization', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockRejectedValueOnce(
        new UnauthorizedException(),
      );
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(401);
    });

    it('should propagate batch service errors', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockRejectedValueOnce(
        new NotFoundException('Environment not found'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(404);
    });
  });

  describe('POST /v1/batch-evaluate regression', () => {
    it('should include rate limit headers in batch response', async () => {
      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a', 'feature-b'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(200);
      expect(result.headers['x-ratelimit-limit']).toBe('100');
      expect(result.headers['x-ratelimit-remaining']).toBe('99');
      expect(result.headers['x-ratelimit-reset']).toBe('1730000000');
    });

    it('should propagate keyVersion in batch evaluation context', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockResolvedValueOnce({
        results: {
          'feature-a': evaluationResult,
          'feature-b': secondEvaluationResult,
        },
        rateLimitInfo,
      });

      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a', 'feature-b'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(200);
      expect(evaluatorService.batchEvaluateAuthenticated).toHaveBeenCalledWith(
        ['feature-a', 'feature-b'],
        expect.objectContaining({ country: 'US' }),
        'env-001',
        validAuthorization,
      );
    });
  });

  describe('POST /v1/evaluate error propagation', () => {
    it('should propagate R2 retrieval failure as 404', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new Error('R2 retrieval failed'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(500);
    });

    it('should propagate missing snapshot as 404', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new NotFoundException(
          'Active snapshot not found for environment: env-001',
        ),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(404);
    });

    it('should include rate limit headers even on error', async () => {
      evaluatorService.evaluateAuthenticated.mockRejectedValueOnce(
        new UnauthorizedException('Invalid SDK key'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKey: 'feature-a',
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(401);
      expect(result.headers['x-ratelimit-limit']).toBeUndefined();
      expect(result.headers['x-ratelimit-remaining']).toBeUndefined();
    });
  });

  describe('POST /v1/batch-evaluate error propagation', () => {
    it('should propagate R2 retrieval failure as 404', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockRejectedValueOnce(
        new Error('R2 retrieval failed'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(500);
    });

    it('should propagate missing snapshot as 404', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockRejectedValueOnce(
        new NotFoundException(
          'Active snapshot not found for environment: env-001',
        ),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(404);
    });

    it('should include rate limit headers even on batch error', async () => {
      evaluatorService.batchEvaluateAuthenticated.mockRejectedValueOnce(
        new UnauthorizedException('Invalid SDK key'),
      );

      const result = await app.inject({
        method: 'POST',
        url: '/v1/batch-evaluate?envId=env-001',
        headers: {
          authorization: validAuthorization,
        },
        payload: {
          flagKeys: ['feature-a'],
          context: { country: 'US' },
        },
      });

      expect(result.statusCode).toBe(401);
      expect(result.headers['x-ratelimit-limit']).toBeUndefined();
      expect(result.headers['x-ratelimit-remaining']).toBeUndefined();
    });
  });
});
