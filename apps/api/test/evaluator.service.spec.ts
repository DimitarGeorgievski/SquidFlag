import { createHmac } from 'node:crypto';
import { describe, it, expect, jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import type { RedisService } from 'src/platform/redis/redis.service';
import type { R2Service } from 'src/platform/storage/r2/r2.service';
import type { RateLimitService } from 'src/platform/rate-limit/rate-limit.service';
import type { AppEnv } from 'src/platform/config/env.schema';
import type { MetricsService } from 'src/platform/metrics/metrics.service';
import type { AuthEventPublisher } from 'src/evaluator/auth-event-publisher';
import { EvaluatorService } from 'src/evaluator/evaluator.service';

const ENV_ID = '01934f2a-7b3c-7abc-8def-0123456789ab';
const ORGANIZATION_ID = 'org-1234';
const PROJECT_ID = '01934f2a-7b3c-7abc-8def-0123456789ac';
const SDK_KEY_ID = 'sk_test1234';
const VALID_SECRET = 'a'.repeat(64);
const PEPPER = 'p'.repeat(32);
const REDIS_KEY = `sdk-key:${SDK_KEY_ID}`;
const SNAPSHOT_KEY = `snapshots/${ENV_ID}/1.json`;

const mockEnv = {
  SDK_KEY_PEPPER: PEPPER,
  EVALUATOR_RATE_LIMIT_PER_MIN: 100,
} as AppEnv;

function hashSecret(secret: string): string {
  return createHmac('sha256', PEPPER).update(secret).digest('hex');
}

function makeSnapshot(flagKeys: string[] = ['new-dashboard', 'checkout-v2']) {
  const flags = Object.fromEntries(
    flagKeys.map((key) => [
      key,
      {
        type: 'BOOLEAN',
        enabled: true,
        defaultValue: true,
        rules: [],
      },
    ]),
  );

  return {
    schemaVersion: 1,
    environment: {
      id: ENV_ID,
      key: 'production',
      version: 1,
      draftRevision: 1,
    },
    flags,
  };
}

function makeService() {
  const snapshot = makeSnapshot();
  const snapshotBody = Buffer.from(JSON.stringify(snapshot));

  const redisClient = {
    status: 'ready' as const,

    get: jest.fn((key: string): string | null => {
      if (key === 'sdk-key:reconciliation:complete') {
        return '1';
      }

      if (key === `active-snapshot:${ENV_ID}`) {
        return SNAPSHOT_KEY;
      }

      return null;
    }),

    sismember: jest.fn(() => 0),

    hget: jest.fn((key: string, field: string) => {
      if (key !== REDIS_KEY) return null;

      const fields: Record<string, string> = {
        secretHash: hashSecret(VALID_SECRET),
        expiresAt: '',
        version: '1',
        organizationId: ORGANIZATION_ID,
        projectId: '',
        environmentId: '',
      };

      return fields[field] ?? null;
    }),

    hgetall: jest.fn((key: string) => {
      if (key !== `env-ownership:${ENV_ID}`) return {};

      return {
        organizationId: ORGANIZATION_ID,
        projectId: PROJECT_ID,
      };
    }),
  };

  const redisService = {
    getClient: () => redisClient,
  } as unknown as RedisService;

  const getObjectMock = jest.fn(() => ({
    body: new Uint8Array(snapshotBody),
    checksum: 'test-checksum',
  }));

  const recordEvaluationDurationMock = jest.fn();
  const incrementCacheHitsMock = jest.fn();
  const incrementCacheMissesMock = jest.fn();
  const incrementCacheErrorsMock = jest.fn();

  const publishMock = jest.fn();

  const checkRateLimitMock = jest.fn(() => ({
    allowed: true,
    remaining: 99,
    resetAt: 1730000000,
  }));

  const r2Service = {
    getObject: getObjectMock,
  } as unknown as R2Service;

  const metricsService = {
    incrementCacheHits: incrementCacheHitsMock,
    incrementCacheMisses: incrementCacheMissesMock,
    incrementCacheErrors: incrementCacheErrorsMock,
    recordEvaluationDuration: recordEvaluationDurationMock,
  } as unknown as MetricsService;

  const authEventPublisher = {
    publish: publishMock,
  } as unknown as AuthEventPublisher;

  const rateLimitService = {
    checkRateLimit: checkRateLimitMock,
  } as unknown as RateLimitService;

  const service = new EvaluatorService(
    redisService,
    r2Service,
    metricsService,
    mockEnv,
    authEventPublisher,
    rateLimitService,
  );

  const authorization = `SdkKey ${SDK_KEY_ID}:${VALID_SECRET}`;

  return {
    service,
    authorization,
    redisClient,
    r2Service,
    metricsService,
    authEventPublisher,
    rateLimitService,
    getObjectMock,
    recordEvaluationDurationMock,
    publishMock,
    checkRateLimitMock,
  };
}

describe('EvaluatorService batch evaluation', () => {
  it('evaluates multiple flags using one snapshot retrieval', async () => {
    const {
      service,
      authorization,
      redisClient,
      getObjectMock,
      checkRateLimitMock,
    } = makeService();

    const result = await service.batchEvaluateAuthenticated(
      ['new-dashboard', 'checkout-v2'],
      {},
      ENV_ID,
      authorization,
    );

    expect(result.results).toEqual({
      'new-dashboard': {
        value: true,
        reason: 'default-value',
      },
      'checkout-v2': {
        value: true,
        reason: 'default-value',
      },
    });

    expect(result.rateLimitInfo).toEqual({
      limit: 100,
      remaining: 99,
      resetAt: 1730000000,
    });

    expect(redisClient.get).toHaveBeenCalledWith(`active-snapshot:${ENV_ID}`);
    expect(getObjectMock).toHaveBeenCalledTimes(1);
    expect(checkRateLimitMock).toHaveBeenCalledTimes(1);
  });

  it('authenticates and rate limits only once for a batch', async () => {
    const { service, authorization, publishMock, checkRateLimitMock } =
      makeService();

    await service.batchEvaluateAuthenticated(
      ['new-dashboard', 'checkout-v2'],
      {},
      ENV_ID,
      authorization,
    );

    expect(publishMock).toHaveBeenCalledTimes(1);
    expect(checkRateLimitMock).toHaveBeenCalledTimes(1);
    expect(checkRateLimitMock).toHaveBeenCalledWith(SDK_KEY_ID);
  });

  it('deduplicates repeated flag keys', async () => {
    const { service, authorization, getObjectMock } = makeService();

    const result = await service.batchEvaluateAuthenticated(
      ['new-dashboard', 'checkout-v2', 'new-dashboard'],
      {},
      ENV_ID,
      authorization,
    );

    expect(Object.keys(result.results)).toEqual([
      'new-dashboard',
      'checkout-v2',
    ]);

    expect(getObjectMock).toHaveBeenCalledTimes(1);
  });

  it('rejects unknown flags before evaluating the batch', async () => {
    const {
      service,
      authorization,
      getObjectMock,
      recordEvaluationDurationMock,
    } = makeService();

    await expect(
      service.batchEvaluateAuthenticated(
        ['new-dashboard', 'unknown-flag'],
        {},
        ENV_ID,
        authorization,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(getObjectMock).toHaveBeenCalledTimes(1);
    expect(recordEvaluationDurationMock).not.toHaveBeenCalled();
  });

  it('does not retrieve a snapshot more than once for duplicate flags', async () => {
    const { service, authorization, redisClient, getObjectMock } =
      makeService();

    await service.batchEvaluateAuthenticated(
      ['new-dashboard', 'new-dashboard', 'new-dashboard'],
      {},
      ENV_ID,
      authorization,
    );

    expect(
      redisClient.get.mock.calls.filter(
        ([key]) => key === `active-snapshot:${ENV_ID}`,
      ),
    ).toHaveLength(1);

    expect(getObjectMock).toHaveBeenCalledTimes(1);
  });

  it('adds the authenticated SDK key version to the evaluation context', async () => {
    const { service, authorization } = makeService();
    const context = { userId: 'user-123' };

    await service.batchEvaluateAuthenticated(
      ['new-dashboard'],
      context,
      ENV_ID,
      authorization,
    );

    expect(context).toEqual({
      userId: 'user-123',
      keyVersion: 1,
    });
  });

  it('preserves single authenticated evaluation behavior', async () => {
    const { service, authorization, getObjectMock, checkRateLimitMock } =
      makeService();

    const result = await service.evaluateAuthenticated(
      'new-dashboard',
      {},
      ENV_ID,
      authorization,
    );

    expect(result.evaluationResult).toEqual({
      value: true,
      reason: 'default-value',
    });

    expect(result.rateLimitInfo).toEqual({
      limit: 100,
      remaining: 99,
      resetAt: 1730000000,
    });

    expect(getObjectMock).toHaveBeenCalledTimes(1);
    expect(checkRateLimitMock).toHaveBeenCalledTimes(1);
  });
});
