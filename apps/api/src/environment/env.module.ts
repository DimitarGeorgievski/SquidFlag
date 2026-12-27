import { Module } from '@nestjs/common';
import { EnvController } from './env.controller';
import { ArchivedEnvironmentController } from './archivedEnvironment.controller';
import { EnvService } from './env.service';

@Module({
  controllers: [EnvController, ArchivedEnvironmentController],
  providers: [EnvService],
  exports: [EnvService],
})
export class EnvModule {}
