import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiCookieAuth,
  ApiParam,
  ApiQuery,
  ApiOkResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { AuditLogService } from './audit-log.service';
import { OrgPermissionGuard } from '../rbac/rbac.guard';
import { RequireOrgPermission } from '../rbac/org-permission.decorator';

@ApiTags('audit-logs')
@Controller('organizations/:orgId/audit-logs')
@UseGuards(OrgPermissionGuard)
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @RequireOrgPermission('audit:view')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List organization audit logs' })
  @ApiParam({ name: 'orgId', description: 'Organization ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiOkResponse({ description: 'Audit logs retrieved successfully' })
  @ApiForbiddenResponse({
    description: 'Insufficient organization permissions',
  })
  @ApiNotFoundResponse({ description: 'Organization not found' })
  async list(
    @Param('orgId') orgId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.auditLogService.getAuditLogs(orgId, page, limit);
  }
}
