import { DynamicModule, Module } from '@nestjs/common';
import type { AppEnv } from '../platform/config/env.schema';
import { APP_ENV } from '../platform/config/app-env.token';
import { SdkKeyService } from './sdk-key.service';
import { SdkKeyController } from './sdk-key.controller';
import { SdkKeyGuard } from './sdk-key.guard';
import { SdkKeyOutboxWorkerService } from './sdk-key.outbox-worker.service';

@Module({})
export class SdkKeyModule {
  static register(config: AppEnv): DynamicModule {
    return {
      module: SdkKeyModule,
      controllers: [SdkKeyController],
      providers: [
        SdkKeyService,
        SdkKeyGuard,
        SdkKeyOutboxWorkerService,
        { provide: APP_ENV, useValue: config },
      ],
      exports: [SdkKeyService, SdkKeyGuard, SdkKeyOutboxWorkerService],
    };
  }
}
