import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { ProjectService } from './project.service';

@ApiTags('projects')
@Controller('projects')
export class ArchivedProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Get('archived')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List archived projects' })
  @ApiOkResponse({
    description: 'Archived projects retrieved successfully',
  })
  async getArchived(@CurrentUser() user: { sub: string }) {
    return this.projectService.getArchivedProjects(user.sub);
  }
}
