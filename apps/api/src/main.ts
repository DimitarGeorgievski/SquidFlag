import './instrument';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { Logger, PinoLogger } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import { GlobalExceptionFilter } from './platform/logging/global-exception.filter';
import { loadEnvironment } from './platform/config/env.loader';
import fastifyCookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { configureSwagger } from './swagger/configuration';

async function bootstrap() {
  const config = loadEnvironment();
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.register(config),
    new FastifyAdapter({
      bodyLimit: 1048576,
      trustProxy: false,
      requestIdHeader: false,
      forceCloseConnections: 'idle',
      genReqId: () => randomUUID(),
    }),
    { bufferLogs: true },
  );
  await app.register(fastifyCookie);
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new GlobalExceptionFilter(await app.resolve(PinoLogger)),
  );
  configureSwagger(app);
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onRequest', (request, reply, done) => {
    reply.header('x-request-id', request.id);
    done();
  });
  app.enableCors({
    origin: config.CORS_ORIGINS,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    credentials: true,
  });
  await app.listen({
    host: config.HOST,
    port: config.PORT,
  });
}
void bootstrap();
