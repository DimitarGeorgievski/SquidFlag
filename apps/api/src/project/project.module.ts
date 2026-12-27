import { Module } from '@nestjs/common';
import { ProjectController } from './project.controller';
import { ProjectService } from './project.service';
import { OrgPermissionGuard } from 'src/rbac/rbac.guard';
import { ArchivedProjectController } from './archivedProject.controller';

@Module({
  controllers: [ProjectController, ArchivedProjectController],
  providers: [ProjectService, OrgPermissionGuard],
  exports: [ProjectService],
})
export class ProjectModule {}
