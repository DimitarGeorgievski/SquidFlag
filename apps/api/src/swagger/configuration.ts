import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('SquidFlag API')
    .setDescription(
      'Self-hosted feature-flag management platform API. Open-source alternative to LaunchDarkly.',
    )
    .setVersion('0.0.1')
    .addTag('health', 'Health check and readiness endpoints')
    .addTag('auth', 'Authentication endpoints')
    .addTag('organizations', 'Organization management')
    .addTag('projects', 'Project management within organizations')
    .addTag('environments', 'Environment configuration per project')
    .addTag('flags', 'Feature flag management')
    .addTag('sdk-keys', 'SDK key creation, rotation and revocation')
    .addTag('evaluation', 'Flag evaluation for SDKs')
    .addCookieAuth(
      'access_token',
      {
        type: 'apiKey',
        in: 'cookie',
        name: 'access_token',
        description: 'JWT access token stored in an HttpOnly cookie.',
      },
      'access_token',
    )
    .addCookieAuth(
      'refresh_token',
      {
        type: 'apiKey',
        in: 'cookie',
        name: 'refresh_token',
        description: 'Refresh token stored in an HttpOnly cookie.',
      },
      'refresh_token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      tryItOutEnabled: true,
    },
  });
}
