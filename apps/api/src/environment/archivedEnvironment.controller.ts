import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { EnvService } from './env.service';

@ApiTags('environments')
@Controller('environments')
export class ArchivedEnvironmentController {
  constructor(private readonly envService: EnvService) {}

  @Get('archived')
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'List archived environments' })
  @ApiOkResponse({
    description: 'Archived environments retrieved successfully',
  })
  async getArchived(@CurrentUser() user: { sub: string }) {
    return this.envService.getArchivedEnvironments(user.sub);
  }
}
