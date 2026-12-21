import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { loadEnvironment } from './platform/config/env.loader';

const config = loadEnvironment();

Sentry.init({
  dsn: config.SENTRY_DSN,
  environment: config.NODE_ENV,
  integrations: [nodeProfilingIntegration()],
  tracesSampleRate: config.NODE_ENV === 'production' ? 0.1 : 1.0,
  profileSessionSampleRate: 1.0,
  profileLifecycle: 'trace',
});
