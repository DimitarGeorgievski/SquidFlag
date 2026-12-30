import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { EnvService } from './env.service';
import {
  CreateEnvironmentDto,
  EnvironmentResponse,
  RenameEnvironmentDto,
} from './dto/env.dto';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { OrgPermissionGuard } from 'src/rbac/rbac.guard';
import { RequireOrgPermission } from 'src/rbac/org-permission.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiForbiddenResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';

const environmentResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b' },
    key: { type: 'string', example: 'production' },
    name: { type: 'string', example: 'Production' },
    organizationId: {
      type: 'string',
      example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
    },
    projectId: {
      type: 'string',
      example: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5a6b',
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    archivedAt: {
      type: 'string',
      format: 'date-time',
      nullable: true,
    },
  },
} as const;

@ApiTags('environments')
@Controller('organizations')
@UseGuards(OrgPermissionGuard)
export class EnvController {
  constructor(private readonly envService: EnvService) {}

  @Get(':orgId/projects/:projectId/environments/:envId/deployment')
  @RequireOrgPermission('environment:view')
  @ApiOperation({ summary: 'Get environment deployment status' })
  @ApiOkResponse({ description: 'Deployment status retrieved successfully' })
  async getDeploymentStatus(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
  ) {
    return this.envService.getDeploymentStatus(orgId, projectId, envId);
  }

  @Get(':orgId/projects/:projectId/environments/:envId/deployment/history')
  @RequireOrgPermission('environment:view')
  @ApiOperation({ summary: 'Get environment deployment history' })
  @ApiOkResponse({ description: 'Deployment history retrieved successfully' })
  async getDeploymentHistory(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
  ) {
    return this.envService.getDeploymentHistory(orgId, projectId, envId);
  }
  @Patch(':orgId/projects/:projectId/environments/:envId/restore')
  @RequireOrgPermission('environment:restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore archived environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiParam({ name: 'envId', description: 'Environment ID' })
  @ApiOkResponse({
    description: 'Environment restored successfully',
    schema: environmentResponseSchema,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async restore(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ): Promise<EnvironmentResponse> {
    return this.envService.restoreEnvironment(
      orgId,
      projectId,
      envId,
      user.sub,
    );
  }
  @Post(':orgId/projects/:projectId/environments')
  @RequireOrgPermission('environment:create')
  @ApiOperation({ summary: 'Create environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'key'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'Production',
        },
        key: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'production',
          description:
            'Lowercase alphanumeric characters separated by single hyphens.',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Environment created successfully',
    schema: environmentResponseSchema,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async create(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() body: CreateEnvironmentDto,
    @CurrentUser() user: { sub: string },
  ): Promise<EnvironmentResponse> {
    return this.envService.createEnvironment(orgId, projectId, body, user.sub);
  }

  @Get(':orgId/projects/:projectId/environments')
  @RequireOrgPermission('environment:view')
  @ApiOperation({ summary: 'List environments in project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiOkResponse({
    description: 'Environments retrieved successfully',
    schema: {
      type: 'array',
      items: environmentResponseSchema,
    },
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async list(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ): Promise<EnvironmentResponse[]> {
    return this.envService.listEnvironments(orgId, projectId);
  }

  @Get(':orgId/projects/:projectId/environments/:envId')
  @RequireOrgPermission('environment:view')
  @ApiOperation({ summary: 'Retrieve environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiParam({ name: 'envId', description: 'Environment ID' })
  @ApiOkResponse({
    description: 'Environment retrieved successfully',
    schema: environmentResponseSchema,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async retrieve(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
  ): Promise<EnvironmentResponse> {
    return this.envService.getEnvironment(orgId, projectId, envId);
  }

  @Patch(':orgId/projects/:projectId/environments/:envId')
  @RequireOrgPermission('environment:rename')
  @ApiOperation({ summary: 'Rename environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiParam({ name: 'envId', description: 'Environment ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'Staging',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Environment renamed successfully',
    schema: environmentResponseSchema,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async rename(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
    @Body() body: RenameEnvironmentDto,
    @CurrentUser() user: { sub: string },
  ): Promise<EnvironmentResponse> {
    return this.envService.renameEnvironment(
      orgId,
      projectId,
      envId,
      body,
      user.sub,
    );
  }

  @Patch(':orgId/projects/:projectId/environments/:envId/archive')
  @RequireOrgPermission('environment:archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiParam({ name: 'envId', description: 'Environment ID' })
  @ApiOkResponse({
    description: 'Environment archived successfully',
    schema: {
      ...environmentResponseSchema,
      properties: {
        ...environmentResponseSchema.properties,
        success: {
          type: 'boolean',
          example: true,
        },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async archive(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ): Promise<EnvironmentResponse & { success: boolean }> {
    const environment = await this.envService.archiveEnvironment(
      orgId,
      projectId,
      envId,
      user.sub,
    );

    return {
      ...environment,
      success: true,
    };
  }
}
