import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SdkKeyService } from './sdk-key.service';
import { CreateSdkKeyDto } from './dto/create-skey.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequireOrgPermission } from '../rbac/org-permission.decorator';
import { OrgPermissionGuard } from '../rbac/rbac.guard';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiForbiddenResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiCookieAuth,
} from '@nestjs/swagger';

@ApiTags('sdk-keys')
@UseGuards(OrgPermissionGuard)
@Controller('sdk-keys')
export class SdkKeyController {
  constructor(private readonly service: SdkKeyService) {}

  @Post('organizations/:orgId/sdk-keys')
  @RequireOrgPermission('sdk:create')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Create SDK key for organization' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'Optional project scope for the SDK key',
        },
        environmentId: {
          type: 'string',
          description: 'Optional environment scope for the SDK key',
        },
        expiresAt: {
          type: 'string',
          format: 'date-time',
          description: 'Optional expiration date for the SDK key',
        },
      },
    },
  })
  @ApiCreatedResponse({ description: 'SDK key created successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async create(
    @Param('orgId') orgId: string,
    @Body() body: CreateSdkKeyDto,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.createKey(
      orgId,
      user.sub,
      body.projectId,
      body.environmentId,
      body.expiresAt,
    );
  }

  @Post('organizations/:orgId/projects/:projId/sdk-keys')
  @RequireOrgPermission('sdk:create')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Create SDK key for project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projId', description: 'Project ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        environmentId: {
          type: 'string',
          description: 'Optional environment scope for the SDK key',
        },
        expiresAt: {
          type: 'string',
          format: 'date-time',
          description: 'Optional expiration date for the SDK key',
        },
      },
    },
  })
  @ApiCreatedResponse({ description: 'SDK key created successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async createForProject(
    @Param('orgId') orgId: string,
    @Param('projId') projId: string,
    @Body() body: CreateSdkKeyDto,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.createKey(
      orgId,
      user.sub,
      projId,
      body.environmentId,
      body.expiresAt,
    );
  }

  @Post('organizations/:orgId/projects/:projId/environments/:envId/sdk-keys')
  @RequireOrgPermission('sdk:create')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Create SDK key for environment' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projId', description: 'Project ID' })
  @ApiParam({ name: 'envId', description: 'Environment ID' })
  @ApiCreatedResponse({ description: 'SDK key created successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async createForEnvironment(
    @Param('orgId') orgId: string,
    @Param('projId') projId: string,
    @Param('envId') envId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.createKey(orgId, user.sub, projId, envId);
  }

  @Get()
  @RequireOrgPermission('sdk:view')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List SDK keys' })
  @ApiQuery({
    name: 'orgId',
    description: 'Organization ID',
    required: true,
  })
  @ApiQuery({
    name: 'projId',
    description: 'Filter by project ID',
    required: false,
  })
  @ApiQuery({
    name: 'envId',
    description: 'Filter by environment ID',
    required: false,
  })
  @ApiOkResponse({ description: 'List of SDK keys retrieved successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async list(
    @CurrentUser() user: { sub: string },
    @Query('orgId') orgId: string,
    @Query('projId') projId?: string,
    @Query('envId') envId?: string,
  ) {
    return this.service.listKeys(user.sub, orgId, projId, envId);
  }

  @Get('organizations/:orgId/sdk-keys/:keyId')
  @RequireOrgPermission('sdk:view')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Get SDK key' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'keyId', description: 'SDK key ID' })
  @ApiOkResponse({ description: 'SDK key details retrieved successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async get(@Param('orgId') orgId: string, @Param('keyId') keyId: string) {
    return this.service.getKey(keyId, orgId);
  }

  @Post('organizations/:orgId/sdk-keys/:keyId/rotate')
  @RequireOrgPermission('sdk:rotate')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Rotate SDK key' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'keyId', description: 'SDK key ID' })
  @ApiCreatedResponse({ description: 'SDK key rotated successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async rotate(
    @Param('orgId') orgId: string,
    @Param('keyId') keyId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.rotateKey(keyId, orgId, user.sub);
  }

  @Post('organizations/:orgId/sdk-keys/:keyId/revoke')
  @RequireOrgPermission('sdk:revoke')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Revoke SDK key' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'keyId', description: 'SDK key ID' })
  @ApiCreatedResponse({ description: 'SDK key revoked successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  async revoke(
    @Param('orgId') orgId: string,
    @Param('keyId') keyId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.service.revokeKey(keyId, orgId, user.sub);
  }
}
