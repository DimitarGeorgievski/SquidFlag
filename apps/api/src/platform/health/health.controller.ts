import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Public } from '../../auth/guards/public.decorator';
import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}
  @Public()
  @ApiOperation({ summary: 'Liveness check' })
  @ApiOkResponse({ description: 'Service is live', example: { status: 'ok' } })
  @Get('live')
  healthCheck() {
    return { status: 'ok' as const };
  }
  @Public()
  @ApiOperation({ summary: 'Readiness check' })
  @ApiOkResponse({ description: 'Service is ready', type: Object })
  @Get('ready')
  readinessCheck() {
    return this.healthService.checkReadiness();
  }
}
