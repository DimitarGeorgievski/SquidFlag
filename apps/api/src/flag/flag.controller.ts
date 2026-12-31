import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FlagService } from './flag.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateFlagDto } from './dto/create-flag.dto';
import { UpdateFlagDto } from './dto/update-flag.dto';
import { BatchUpdateEnvConfigDto } from './dto/batch-update-env-config.dto';
import { CreateRuleDto } from './dto/create-rule.dto';
import { UpdateRuleDto } from './dto/update-rule.dto';
import { RevertDraftDto } from './dto/update-flag.dto';
import { RequireOrgPermission } from 'src/rbac/org-permission.decorator';
import { OrgPermissionGuard } from 'src/rbac/rbac.guard';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiCookieAuth,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
} from '@nestjs/swagger';
import { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

const conditionSchema: SchemaObject = {
  type: 'object',
  required: ['attribute', 'operator', 'value'],
  properties: {
    attribute: {
      type: 'string',
      example: 'country',
    },
    operator: {
      type: 'string',
      enum: [
        'equals',
        'notEquals',
        'in',
        'notIn',
        'startsWith',
        'endsWith',
        'contains',
        'gt',
        'gte',
        'lt',
        'lte',
        'exists',
        'versionEquals',
        'versionGt',
        'versionGte',
        'versionLt',
        'versionLte',
      ],
      example: 'equals',
    },
    value: {
      example: 'MK',
    },
  },
};

const ruleInputSchema: SchemaObject = {
  type: 'object',
  required: ['priority', 'conditions', 'value'],
  properties: {
    priority: {
      type: 'integer',
      minimum: 1,
      example: 1,
    },
    conditions: {
      type: 'array',
      items: conditionSchema,
    },
    value: {
      type: 'boolean',
      example: true,
    },
  },
};

const flagResponseSchema: SchemaObject = {
  type: 'object',
  properties: {
    key: {
      type: 'string',
      example: 'new-checkout',
    },
    name: {
      type: 'string',
      example: 'New Checkout',
    },
    organizationId: {
      type: 'string',
    },
    projectId: {
      type: 'string',
    },
    flagType: {
      type: 'string',
      example: 'BOOLEAN',
    },
    environmentConfigs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
      },
    },
    envRevision: {
      type: 'integer',
      example: 3,
    },
  },
};

const successResponseSchema: SchemaObject = {
  type: 'object',
  required: ['success'],
  properties: {
    success: {
      type: 'boolean',
      example: true,
    },
  },
};

const ruleResponseSchema: SchemaObject = {
  type: 'object',
  required: ['id', 'priority', 'conditions', 'result'],
  properties: {
    id: {
      type: 'string',
    },
    priority: {
      type: 'integer',
      example: 1,
    },
    conditions: {
      type: 'array',
      items: conditionSchema,
    },
    result: {
      type: 'boolean',
      example: true,
    },
  },
};

const comparisonResponseSchema: SchemaObject = {
  type: 'object',
  required: ['projectId', 'comparisonMode', 'results'],
  properties: {
    projectId: {
      type: 'string',
    },
    comparisonMode: {
      type: 'string',
      enum: ['across-environments'],
    },
    results: {
      type: 'array',
      items: {
        type: 'object',
        required: ['flagKey', 'flagName', 'environments'],
        properties: {
          flagKey: {
            type: 'string',
          },
          flagName: {
            type: 'string',
          },
          environments: {
            type: 'array',
            items: {
              oneOf: [
                {
                  type: 'object',
                  required: [
                    'environmentId',
                    'environmentKey',
                    'environmentName',
                    'configured',
                  ],
                  properties: {
                    environmentId: {
                      type: 'string',
                    },
                    environmentKey: {
                      type: 'string',
                    },
                    environmentName: {
                      type: 'string',
                    },
                    configured: {
                      type: 'boolean',
                      enum: [false],
                    },
                  },
                },
                {
                  type: 'object',
                  required: [
                    'environmentId',
                    'environmentKey',
                    'environmentName',
                    'configured',
                    'enabled',
                    'defaultValue',
                  ],
                  properties: {
                    environmentId: {
                      type: 'string',
                    },
                    environmentKey: {
                      type: 'string',
                    },
                    environmentName: {
                      type: 'string',
                    },
                    configured: {
                      type: 'boolean',
                      enum: [true],
                    },
                    enabled: {
                      type: 'boolean',
                    },
                    defaultValue: {
                      type: 'boolean',
                    },
                  },
                },
              ],
            },
          },
          differences: {
            type: 'object',
            properties: {
              enabled: {
                type: 'object',
                properties: {
                  values: {
                    type: 'object',
                    additionalProperties: {
                      type: 'boolean',
                    },
                  },
                  note: {
                    type: 'string',
                  },
                },
              },
              defaultValue: {
                type: 'object',
                properties: {
                  values: {
                    type: 'object',
                    additionalProperties: {
                      type: 'boolean',
                    },
                  },
                  note: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

const batchUpdateResponseSchema: SchemaObject = {
  type: 'object',
  required: ['projectId', 'updatedCount', 'updatedEnvironments'],
  properties: {
    projectId: {
      type: 'string',
    },
    updatedCount: {
      type: 'integer',
      example: 2,
    },
    updatedEnvironments: {
      type: 'array',
      items: {
        type: 'object',
        required: ['environmentId', 'draftRevision', 'updatedFlags'],
        properties: {
          environmentId: {
            type: 'string',
          },
          draftRevision: {
            type: 'integer',
          },
          updatedFlags: {
            type: 'array',
            items: {
              type: 'object',
              required: ['flagKey', 'changedFields'],
              properties: {
                flagKey: {
                  type: 'string',
                },
                changedFields: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: ['enabled', 'defaultValue'],
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

const publishResponseSchema: SchemaObject = {
  type: 'object',
  required: ['success', 'publishedSnapshot', 'draftRevision'],
  properties: {
    success: {
      type: 'boolean',
      example: true,
    },
    publishedSnapshot: {
      type: 'object',
      required: ['id', 'version', 'status', 'storageKey'],
      properties: {
        id: {
          type: 'string',
        },
        version: {
          type: 'integer',
        },
        status: {
          type: 'string',
          enum: ['ACTIVE', 'FAILED'],
        },
        storageKey: {
          type: 'string',
        },
      },
    },
    draftRevision: {
      type: 'integer',
    },
  },
};

@Controller('flags')
@ApiTags('flags')
@ApiCookieAuth('access_token')
@UseGuards(OrgPermissionGuard)
export class FlagController {
  constructor(private readonly service: FlagService) {}

  @Post()
  @RequireOrgPermission('flag:create')
  @ApiOperation({ summary: 'Create flag' })
  @ApiCreatedResponse({
    description: 'Flag created successfully',
    schema: flagResponseSchema,
  })
  @ApiBody({
    description: 'Flag configuration to create',
    schema: {
      type: 'object',
      required: ['name', 'key', 'defaultValue', 'enabled'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'New Checkout',
        },
        key: {
          type: 'string',
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          maxLength: 63,
          example: 'new-checkout',
        },
        defaultValue: {
          type: 'boolean',
          example: false,
        },
        enabled: {
          type: 'boolean',
          example: true,
        },
        description: {
          type: 'string',
          example: 'Enables the new checkout experience',
        },
        rules: {
          type: 'array',
          items: ruleInputSchema,
        },
      },
    },
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiBadRequestResponse({ description: 'Invalid flag data' })
  @ApiNotFoundResponse({
    description: 'Project, organization or environment not found',
  })
  @ApiConflictResponse({ description: 'Flag key already exists' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async create(
    @Body() body: CreateFlagDto,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @Query('enabled') enabled: boolean,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.createFlag(user.sub, orgId, projId, envId, body);
  }

  @Get()
  @RequireOrgPermission('flag:view')
  @ApiOperation({ summary: 'List flags' })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiQuery({
    name: 'enabled',
    description: 'Filter flags by enabled status',
    required: false,
    enum: ['true', 'false'],
  })
  @ApiResponse({
    status: 200,
    description: 'Flags and their environment configurations',
    schema: {
      type: 'object',
      required: ['flags', 'configs'],
      properties: {
        flags: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
        configs: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid enabled query parameter',
  })
  @ApiNotFoundResponse({
    description: 'Project, organization or environment not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async list(
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() _user: { sub: string },
    @Query('enabled') enabled?: string,
    @Query('archived') archived?: string,
  ) {
    const parseBooleanQuery = (
      value: string | undefined,
      parameter: string,
    ): boolean | undefined => {
      if (value === undefined) return undefined;
      if (value === 'true') return true;
      if (value === 'false') return false;

      throw new BadRequestException(
        `Invalid value for ${parameter} query parameter; expected "true" or "false"`,
      );
    };

    const enabledFilter = parseBooleanQuery(enabled, 'enabled');
    const archivedFilter = parseBooleanQuery(archived, 'archived');

    return this.service.listFlags(
      orgId,
      projId,
      envId,
      enabledFilter,
      archivedFilter ?? false,
    );
  }

  @Get('comparison')
  @RequireOrgPermission('flag:view')
  @ApiOperation({ summary: 'Compare flag configurations across environments' })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Flag configuration comparison results',
    schema: comparisonResponseSchema,
  })
  @ApiNotFoundResponse({
    description: 'Project or organization not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async comparison(
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
  ) {
    return this.service.compareConfigurations(orgId, projId);
  }

  @Patch('batch-update')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Batch update environment configuration' })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiBody({
    description: 'Environment configuration updates',
    schema: {
      type: 'object',
      required: ['projectId', 'flagKeys', 'updates'],
      properties: {
        projectId: {
          type: 'string',
          format: 'uuid',
        },
        flagKeys: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'string',
          },
          example: ['new-checkout', 'dark-mode'],
        },
        updates: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            required: ['environmentId'],
            properties: {
              environmentId: {
                type: 'string',
                format: 'uuid',
              },
              enabled: {
                type: 'boolean',
              },
              defaultValue: {
                type: 'boolean',
              },
            },
            anyOf: [{ required: ['enabled'] }, { required: ['defaultValue'] }],
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Batch update completed',
    schema: batchUpdateResponseSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid update data or project ID mismatch',
  })
  @ApiNotFoundResponse({
    description: 'Project, environment, flag or configuration not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async batchUpdate(
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Body() body: BatchUpdateEnvConfigDto,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.batchUpdateEnvConfig(orgId, projId, body, user.sub);
  }

  @Get(':flagKey')
  @RequireOrgPermission('flag:view')
  @ApiOperation({ summary: 'Get flag detail' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Flag, environment configuration and rules',
    schema: {
      type: 'object',
      required: ['flag', 'config', 'rules'],
      properties: {
        flag: {
          type: 'object',
          additionalProperties: true,
        },
        config: {
          type: 'object',
          additionalProperties: true,
        },
        rules: {
          type: 'array',
          items: ruleResponseSchema,
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag or configuration not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async detail(
    @Param('flagKey') flagKey: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() _user: { sub: string },
  ) {
    return this.service.getFlag(flagKey, orgId, projId, envId);
  }

  @Patch(':flagKey')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Update flag' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'New Checkout',
        },
        enabled: {
          type: 'boolean',
        },
        defaultValue: {
          type: 'boolean',
        },
        description: {
          type: 'string',
          nullable: true,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Flag and environment configuration updated',
    schema: {
      type: 'object',
      required: ['flag', 'config', 'envRevision'],
      properties: {
        flag: {
          type: 'object',
          additionalProperties: true,
        },
        config: {
          type: 'object',
          additionalProperties: true,
        },
        envRevision: {
          type: 'integer',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid flag data or no fields provided',
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag or configuration not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async update(
    @Param('flagKey') flagKey: string,
    @Body() body: UpdateFlagDto,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.updateFlag(
      flagKey,
      orgId,
      projId,
      envId,
      {
        name: body.name,
        enabled: body.enabled,
        defaultValue: body.defaultValue,
        description: body.description,
      },
      user.sub,
    );
  }

  @Delete(':flagKey')
  @RequireOrgPermission('flag:delete')
  @ApiOperation({ summary: 'Delete flag' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Flag archived successfully',
    schema: successResponseSchema,
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag or configuration not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async delete(
    @Param('flagKey') flagKey: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.deleteFlag(flagKey, orgId, projId, envId, user.sub);
  }
  @HttpCode(HttpStatus.OK)
  @Post(':flagKey/restore')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Restore archived flag' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Flag restored successfully',
    schema: successResponseSchema,
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment or archived flag not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async restore(
    @Param('flagKey') flagKey: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.restoreFlag(flagKey, orgId, projId, envId, user.sub);
  }

  @Post(':flagKey/rules')
  @RequireOrgPermission('rule:create')
  @ApiOperation({ summary: 'Add rule to flag' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiBody({
    schema: ruleInputSchema,
  })
  @ApiCreatedResponse({
    description: 'Rule added successfully',
    schema: ruleResponseSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid rule data or conditions',
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag or configuration not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async addRule(
    @Param('flagKey') flagKey: string,
    @Body() body: CreateRuleDto,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.addRule(
      flagKey,
      orgId,
      projId,
      envId,
      {
        priority: body.priority,
        conditions: body.conditions,
        value: body.value,
      },
      user.sub,
    );
  }

  @Patch(':flagKey/rules/:ruleId')
  @RequireOrgPermission('rule:edit')
  @ApiOperation({ summary: 'Update flag rule' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiParam({
    name: 'ruleId',
    description: 'Rule ID',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        priority: {
          type: 'integer',
          minimum: 1,
        },
        conditions: {
          type: 'array',
          items: conditionSchema,
        },
        value: {
          type: 'boolean',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Rule updated successfully',
    schema: {
      type: 'object',
      required: ['priority', 'conditions', 'result', 'envRevision'],
      properties: {
        priority: {
          type: 'integer',
        },
        conditions: {
          type: 'array',
          items: conditionSchema,
        },
        result: {
          type: 'boolean',
        },
        envRevision: {
          type: 'integer',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid rule data or no fields provided',
  })
  @ApiNotFoundResponse({
    description: 'Project, organization, environment, flag or rule not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async updateRule(
    @Param('flagKey') flagKey: string,
    @Param('ruleId') ruleId: string,
    @Body() body: UpdateRuleDto,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.updateRule(
      flagKey,
      ruleId,
      orgId,
      projId,
      envId,
      {
        priority: body.priority,
        conditions: body.conditions,
        value: body.value,
      },
      user.sub,
    );
  }

  @Delete(':flagKey/rules/:ruleId')
  @RequireOrgPermission('rule:delete')
  @ApiOperation({ summary: 'Remove flag rule' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiParam({
    name: 'ruleId',
    description: 'Rule ID',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Rule removed successfully',
    schema: successResponseSchema,
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag, configuration or rule not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async removeRule(
    @Param('flagKey') flagKey: string,
    @Param('ruleId') ruleId: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.removeRule(
      flagKey,
      ruleId,
      orgId,
      projId,
      envId,
      user.sub,
    );
  }

  @HttpCode(HttpStatus.OK)
  @Post(':flagKey/draft/save')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Save flag draft' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Draft saved successfully',
    schema: successResponseSchema,
  })
  @ApiNotFoundResponse({
    description: 'Project, organization, environment or flag not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async saveDraft(
    @Param('flagKey') flagKey: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.saveDraft(flagKey, orgId, projId, envId, user.sub);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':flagKey/draft/discard')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Discard flag draft' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description:
      'Draft discarded. Success is false when no active snapshot exists.',
    schema: successResponseSchema,
  })
  @ApiNotFoundResponse({
    description: 'Project, organization, environment or flag not found',
  })
  @ApiBadRequestResponse({
    description: 'Snapshot checksum mismatch or R2 service unavailable',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async discardDraft(
    @Param('flagKey') flagKey: string,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
  ) {
    return this.service.discardDraft(flagKey, orgId, projId, envId);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':flagKey/draft/revert')
  @RequireOrgPermission('flag:edit')
  @ApiOperation({ summary: 'Revert flag draft to a published version' })
  @ApiParam({
    name: 'flagKey',
    description: 'Flag key',
    example: 'new-checkout',
  })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['targetVersion'],
      properties: {
        targetVersion: {
          type: 'integer',
          minimum: 1,
          example: 2,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Draft reverted successfully',
    schema: successResponseSchema,
  })
  @ApiBadRequestResponse({
    description: 'Invalid target version or snapshot data',
  })
  @ApiNotFoundResponse({
    description:
      'Project, organization, environment, flag or snapshot not found',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async revertDraft(
    @Param('flagKey') flagKey: string,
    @Body() body: RevertDraftDto,
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
  ) {
    return this.service.revertDraft(flagKey, orgId, projId, envId, body);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':flagKey/publish')
  @RequireOrgPermission('publish')
  @ApiOperation({ summary: 'Publish flag snapshot' })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID. Optional when projId is provided.',
    required: false,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Project ID',
    required: true,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Environment ID',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description:
      'Snapshot publish result. Success may be false if publishing fails.',
    schema: publishResponseSchema,
  })
  @ApiNotFoundResponse({
    description: 'Project, organization or environment not found',
  })
  @ApiConflictResponse({
    description: 'Publish lock lost or environment configuration changed',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async publish(
    @Query('orgId') orgId: string,
    @Query('projId') projId: string,
    @Query('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.publishSnapshot(orgId, projId, envId, user.sub);
  }
}
