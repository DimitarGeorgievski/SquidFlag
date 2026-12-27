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
import { ProjectService } from './project.service';
import { CreateProjectDto, RenameProjectDto } from './dto/project.dto';
import { ProjectResponse } from './types/project.type';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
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

const projectResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    organizationId: { type: 'string' },
    name: { type: 'string' },
    slug: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
    archivedAt: {
      type: 'string',
      format: 'date-time',
      nullable: true,
    },
  },
};

@ApiTags('projects')
@Controller('organizations')
@UseGuards(OrgPermissionGuard)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}
  @Patch(':orgId/projects/:projectId/restore')
  @RequireOrgPermission('project:restore')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Restore archived project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiOkResponse({ description: 'Project restored successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Project or organization not found' })
  async restore(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.projectService.restoreProject(orgId, projectId, user.sub);
  }
  @Post(':orgId/projects')
  @RequireOrgPermission('project:create')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Create project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'slug'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'My Project',
        },
        slug: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'my-project',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Project created successfully',
    schema: projectResponseSchema,
  })
  @ApiBadRequestResponse({ description: 'Invalid project data' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async create(
    @Param('orgId') orgId: string,
    @Body() body: CreateProjectDto,
    @CurrentUser() user: { sub: string },
  ): Promise<ProjectResponse> {
    return this.projectService.createProject(body, orgId, user.sub);
  }

  @Get(':orgId/projects')
  @RequireOrgPermission('project:view')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List projects in organization' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiOkResponse({
    description: 'Projects retrieved successfully',
    schema: {
      type: 'array',
      items: projectResponseSchema,
    },
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async list(@Param('orgId') orgId: string): Promise<ProjectResponse[]> {
    return this.projectService.getProjects(orgId);
  }

  @Get(':orgId/projects/:projectId')
  @RequireOrgPermission('project:view')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Retrieve project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiOkResponse({
    description: 'Project retrieved successfully',
    schema: projectResponseSchema,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Project not found' })
  async retrieve(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ): Promise<ProjectResponse> {
    return this.projectService.getProject(orgId, projectId);
  }

  @Patch(':orgId/projects/:projectId/rename')
  @RequireOrgPermission('project:rename')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Rename project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          example: 'Updated Project',
        },
        slug: {
          type: 'string',
          maxLength: 63,
          pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
          example: 'updated-project',
        },
      },
      anyOf: [{ required: ['name'] }, { required: ['slug'] }],
    },
  })
  @ApiOkResponse({
    description: 'Project renamed successfully',
    schema: projectResponseSchema,
  })
  @ApiBadRequestResponse({ description: 'Invalid project data' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Project not found' })
  async rename(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() body: RenameProjectDto,
    @CurrentUser() user: { sub: string },
  ): Promise<ProjectResponse> {
    return this.projectService.renameProject(orgId, projectId, body, user.sub);
  }

  @Patch(':orgId/projects/:projectId/archive')
  @RequireOrgPermission('project:archive')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Archive project' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiOkResponse({
    description: 'Project archived successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Project not found' })
  async archive(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: { sub: string },
  ): Promise<{ success: boolean }> {
    return this.projectService.archiveProject(orgId, projectId, user.sub);
  }
}
