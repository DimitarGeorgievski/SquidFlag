import {
  Controller,
  Post,
  Body,
  Patch,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
  Get,
} from '@nestjs/common';
import { OrgService } from './org.service';
import { CreateOrganizationDto, RenameOrganizationDto } from './dto/org.dto';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { OrgCreationResponse } from './types/org.type';
import { OrgPermissionGuard } from 'src/rbac/rbac.guard';
import { RequireOrgPermission } from 'src/rbac/org-permission.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiBody,
  ApiCookieAuth,
} from '@nestjs/swagger';

@ApiTags('organizations')
@Controller('organizations')
export class OrgController {
  constructor(private readonly orgService: OrgService) {}

  @Get('archived')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List archived organizations' })
  @ApiOkResponse({
    description: 'Archived organizations retrieved successfully',
  })
  async getArchived(@CurrentUser() user: { sub: string }) {
    return this.orgService.getArchivedOrganizations(user.sub);
  }

  @Patch(':orgId/restore')
  @UseGuards(OrgPermissionGuard)
  @RequireOrgPermission('organization:restore')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Restore archived organization' })
  @ApiParam({
    name: 'orgId',
    description: 'Organization ID',
  })
  @ApiOkResponse({ description: 'Organization restored successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async restore(
    @Param('orgId') orgId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.orgService.restoreOrganization(orgId, user.sub);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create organization' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'slug'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'My Organization',
        },
        slug: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'my-organization',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Organization created successfully',
    schema: {
      type: 'object',
      properties: {
        organization: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            slug: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        membership: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            role: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid organization data' })
  async create(
    @Body() body: CreateOrganizationDto,
    @CurrentUser() user: { sub: string },
  ): Promise<OrgCreationResponse> {
    return this.orgService.createOrganization(body, user.sub);
  }

  @Patch(':orgId/rename')
  @UseGuards(OrgPermissionGuard)
  @RequireOrgPermission('organization:rename')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Rename organization' })
  @ApiParam({
    name: 'orgId',
    description: 'Organization ID',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'Updated Organization',
        },
        slug: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'updated-organization',
        },
      },
      anyOf: [{ required: ['name'] }, { required: ['slug'] }],
    },
  })
  @ApiOkResponse({ description: 'Organization renamed successfully' })
  @ApiBadRequestResponse({ description: 'Invalid organization data' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async rename(
    @Param('orgId') orgId: string,
    @Body() body: RenameOrganizationDto,
    @CurrentUser() user: { sub: string },
  ) {
    return this.orgService.renameOrganization(orgId, body, user.sub);
  }

  @Patch(':orgId/archive')
  @UseGuards(OrgPermissionGuard)
  @RequireOrgPermission('organization:archive')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Archive organization' })
  @ApiParam({
    name: 'orgId',
    description: 'Organization ID',
  })
  @ApiOkResponse({ description: 'Organization archived successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async archive(
    @Param('orgId') orgId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.orgService.archiveOrganization(orgId, user.sub);
  }
}
