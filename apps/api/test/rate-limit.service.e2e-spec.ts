import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from '@jest/globals';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import type { AppEnv } from 'src/platform/config/env.schema';
import { RateLimitService } from 'src/platform/rate-limit/rate-limit.service';
import type { RedisService } from 'src/platform/redis/redis.service';
import { e2eConfig } from './test-config';

const RATE_LIMIT = 10;
const WINDOW_SECONDS = 3;

const trackedKeys = new Set<string>();

let redis: Redis;
let service: RateLimitService;

function createKeyId(): string {
  const keyId = `rate-limit-e2e-${randomUUID()}`;
  trackedKeys.add(`rate-limit:sdk-key:${keyId}`);
  return keyId;
}

describe('RateLimitService Redis integration', () => {
  beforeAll(async () => {
    const redisUrl = e2eConfig.REDIS_URL;
    if (!redisUrl) {
      throw new Error('E2E_REDIS_URL is required');
    }
    redis = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 0,
    });

    await redis.connect();

    const redisService = {
      getClient: () => redis,
    } as unknown as RedisService;

    const mockEnv = {
      EVALUATOR_RATE_LIMIT_PER_MIN: RATE_LIMIT,
      EVALUATOR_RATE_LIMIT_WINDOW_S: WINDOW_SECONDS,
    } as AppEnv;

    service = new RateLimitService(redisService, mockEnv);
  });

  afterEach(async () => {
    if (trackedKeys.size > 0) {
      await redis.del(...trackedKeys);
      trackedKeys.clear();
    }
  });

  afterAll(async () => {
    if (redis?.status === 'ready') {
      await redis.quit();
    } else {
      redis?.disconnect();
    }
  });

  it('allows exactly the configured number of concurrent requests', async () => {
    const keyId = createKeyId();

    const results = await Promise.all(
      Array.from({ length: 50 }, () => service.checkRateLimit(keyId)),
    );

    expect(results.filter((result) => result.allowed)).toHaveLength(10);
    expect(results.filter((result) => !result.allowed)).toHaveLength(40);
    expect(await redis.get(`rate-limit:sdk-key:${keyId}`)).toBe('50');
  });

  it('maintains independent rate limits for different SDK keys', async () => {
    const firstKeyId = createKeyId();
    const secondKeyId = createKeyId();

    await Promise.all([
      service.checkRateLimit(firstKeyId),
      service.checkRateLimit(firstKeyId),
    ]);

    await service.checkRateLimit(secondKeyId);

    expect(await redis.get(`rate-limit:sdk-key:${firstKeyId}`)).toBe('2');
    expect(await redis.get(`rate-limit:sdk-key:${secondKeyId}`)).toBe('1');
  });

  it('sets an expiration on the rate limit key', async () => {
    const keyId = createKeyId();

    await service.checkRateLimit(keyId);

    const ttl = await redis.ttl(`rate-limit:sdk-key:${keyId}`);

    expect(ttl).toBeGreaterThanOrEqual(1);
    expect(ttl).toBeLessThanOrEqual(WINDOW_SECONDS);
  });

  it('allows requests again after the rate limit window expires', async () => {
    const keyId = createKeyId();

    await service.checkRateLimit(keyId);

    await new Promise((resolve) =>
      setTimeout(resolve, (WINDOW_SECONDS + 1) * 1000),
    );

    const result = await service.checkRateLimit(keyId);

    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(RATE_LIMIT - 1);
    expect(await redis.get(`rate-limit:sdk-key:${keyId}`)).toBe('1');
  });
});
