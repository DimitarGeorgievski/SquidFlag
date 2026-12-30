import { Module } from '@nestjs/common';
import { PrismaModule } from '../platform/database/prisma.module';
import { AuditLogController } from './audit-log.controller';
import { AuditLogService } from './audit-log.service';
import { OrgPermissionGuard } from '../rbac/rbac.guard';

@Module({
  imports: [PrismaModule],
  controllers: [AuditLogController],
  providers: [AuditLogService, OrgPermissionGuard],
})
export class AuditLogModule {}
