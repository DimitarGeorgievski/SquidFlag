import { Module } from '@nestjs/common';
import { APP_ENV } from 'src/platform/config/app-env.token';
import { RedisModule } from 'src/platform/redis/redis.module';
import { MetricsModule } from 'src/platform/metrics/metrics.module';
import { EvaluatorController } from './evaluator.controller';
import { EvaluatorService } from './evaluator.service';
import { R2Service } from 'src/platform/storage/r2/r2.service';
import { AppEnv } from 'src/platform/config/env.schema';
import { RateLimitService } from 'src/platform/rate-limit/rate-limit.service';
import { AuthEventPublisher } from './auth-event-publisher';

@Module({})
export class EvaluatorModule {
  static register(config: AppEnv) {
    return {
      module: EvaluatorModule,
      imports: [RedisModule, MetricsModule],
      providers: [
        EvaluatorService,
        R2Service,
        AuthEventPublisher,
        RateLimitService,
        { provide: APP_ENV, useValue: config },
      ],
      controllers: [EvaluatorController],
      exports: [EvaluatorService],
    };
  }
}
