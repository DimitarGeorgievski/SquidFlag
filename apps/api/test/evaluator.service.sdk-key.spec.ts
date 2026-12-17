import { createHmac } from 'node:crypto';
import type { RedisService } from 'src/platform/redis/redis.service';
import type { R2Service } from 'src/platform/storage/r2/r2.service';
import { describe, it, expect, jest } from '@jest/globals';
import {
  UnauthorizedException,
  ServiceUnavailableException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import {
  EvaluatorService,
  RateLimitExceededException,
} from 'src/evaluator/evaluator.service';
import { type RateLimitService } from 'src/platform/rate-limit/rate-limit.service';
import type { AppEnv } from 'src/platform/config/env.schema';
import type { MetricsService } from 'src/platform/metrics/metrics.service';
import { type AuthEventPublisher } from 'src/evaluator/auth-event-publisher';
import { type EvaluationContext } from '@squidflag/contracts';

const ENV_ID = '01934f2a-7b3c-7abc-8def-0123456789ab';
const PROJECT_ID = '01934f2a-7b3c-7abc-8def-0123456789ac';
const ORGANIZATION_ID = 'org-1234';
const SDK_KEY_ID = 'sk_test1234';
const VALID_SECRET = 'a'.repeat(64);
const INVALID_SECRET = 'b'.repeat(64);
const PEPPER = 'p'.repeat(32);
const STORAGE_KEY = `snapshots/${ENV_ID}/1.json`;
const REDIS_KEY = `sdk-key:${SDK_KEY_ID}`;

const mockEnv = {
  SDK_KEY_PEPPER: PEPPER,
  EVALUATOR_RATE_LIMIT_PER_MIN: 100,
} as AppEnv;

type KeyFields = {
  secretHash: string | null;
  projectId: string | null;
  environmentId: string | null;
  organizationId: string | null;
  expiresAt?: string | null;
  version?: string | null;
};

function hashSecret(secret: string): string {
  return createHmac('sha256', PEPPER).update(secret).digest('hex');
}

function makeService(
  fields: KeyFields,
  options?: {
    reconciliationComplete?: string | null;
    revoked?: number;
    redisStatus?: 'ready' | 'connecting';
    environmentOwnership?: {
      organizationId: string;
      projectId: string;
    } | null;
  },
) {
  const hget = jest.fn((key: string, field: string): string | null => {
    if (key !== REDIS_KEY) {
      return null;
    }

    if (field === 'secretHash') {
      return fields.secretHash;
    }

    if (field === 'projectId') {
      return fields.projectId;
    }

    if (field === 'environmentId') {
      return fields.environmentId;
    }

    if (field === 'organizationId') {
      return fields.organizationId ?? '';
    }
    if (field === 'expiresAt') {
      return fields.expiresAt ?? null;
    }
    if (field === 'version') {
      return fields.version ?? null;
    }

    return null;
  });

  const redisClient = {
    status: options?.redisStatus ?? ('ready' as const),
    hget,
    get: jest.fn((key: string): Promise<string | null> => {
      if (key === 'sdk-key:reconciliation:complete') {
        return Promise.resolve(options?.reconciliationComplete ?? '1');
      }

      if (key === `active-snapshot:${ENV_ID}`) {
        return Promise.resolve(STORAGE_KEY);
      }

      return Promise.resolve(null);
    }),
    sismember: jest
      .fn<(key: string, member: string) => Promise<number>>()
      .mockResolvedValue(options?.revoked ?? 0),
    hgetall: jest.fn((key: string) => {
      if (key !== `env-ownership:${ENV_ID}`) return {};
      if (options?.environmentOwnership === null) {
        return {};
      }
      return (
        options?.environmentOwnership ?? {
          organizationId: ORGANIZATION_ID,
          projectId: PROJECT_ID,
        }
      );
    }),
  };

  const redisService = {
    getClient: () => redisClient,
  } as unknown as RedisService;

  const authEventPublisher = {
    publish: jest.fn(),
  } as unknown as AuthEventPublisher;

  const checkRateLimit = jest
    .fn<RateLimitService['checkRateLimit']>()
    .mockResolvedValue({
      allowed: true,
      remaining: 99,
      resetAt: 1730000000,
    });

  const rateLimitService = {
    checkRateLimit,
  } as unknown as RateLimitService;

  const getObject = jest.fn<R2Service['getObject']>().mockResolvedValue({
    body: Buffer.from(
      JSON.stringify({
        schemaVersion: 1,
        environment: {
          id: ENV_ID,
          key: 'production',
          version: 1,
          draftRevision: 0,
        },
        flags: {
          'feature-a': {
            type: 'BOOLEAN',
            enabled: true,
            defaultValue: false,
            rules: [
              {
                id: '01934f2a-7b3c-7abc-8def-0123456789ac',
                priority: 10,
                conditions: [
                  { operator: 'equals', attribute: 'country', value: 'US' },
                ],
                value: true,
              },
            ],
          },
        },
      }),
    ),
    checksum: 'abc123',
  });

  const r2Service = {
    getObject,
  } as unknown as R2Service;

  const service = new EvaluatorService(
    redisService,
    r2Service,
    {} as MetricsService,
    mockEnv,
    authEventPublisher,
    rateLimitService,
  );

  return {
    service,
    hget,
    redisClient,
    checkRateLimit,
    getObject,
  };
}

describe('EvaluatorService SDK key resolution', () => {
  describe('evaluateAuthenticated', () => {
    it('does not evaluate flags when SDK key authentication fails', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      const evaluateSpy = jest
        .spyOn(service, 'evaluate')
        .mockResolvedValue({} as never);

      await expect(
        service.evaluateAuthenticated(
          'new-dashboard',
          {},
          ENV_ID,
          `SdkKey ${SDK_KEY_ID}:${INVALID_SECRET}`,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(evaluateSpy).not.toHaveBeenCalled();
    });

    it('does not evaluate flags when SDK key scope is unauthorized', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: 'another-project',
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      const evaluateSpy = jest
        .spyOn(service, 'evaluate')
        .mockResolvedValue({} as never);

      await expect(
        service.evaluateAuthenticated(
          'new-dashboard',
          {},
          ENV_ID,
          `SdkKey ${SDK_KEY_ID}:${VALID_SECRET}`,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(evaluateSpy).not.toHaveBeenCalled();
    });

    it('evaluates flags after successful SDK key authentication', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      const expectedResult = {} as never;

      const evaluateSpy = jest
        .spyOn(service, 'evaluate')
        .mockResolvedValue(expectedResult);

      await expect(
        service.evaluateAuthenticated(
          'new-dashboard',
          {},
          ENV_ID,
          `SdkKey ${SDK_KEY_ID}:${VALID_SECRET}`,
        ),
      ).resolves.toEqual({
        evaluationResult: expectedResult,
        rateLimitInfo: {
          limit: 100,
          remaining: 99,
          resetAt: 1730000000,
        },
      });

      expect(evaluateSpy).toHaveBeenCalledWith(
        'new-dashboard',
        { keyVersion: 1 },
        ENV_ID,
      );
    });
  });

  describe('rate limiting and batch evaluation', () => {
    const authorization = `SdkKey ${SDK_KEY_ID}:${VALID_SECRET}`;

    const validFields: KeyFields = {
      secretHash: hashSecret(VALID_SECRET),
      projectId: null,
      environmentId: null,
      organizationId: ORGANIZATION_ID,
      version: '7',
    };

    it('throws RateLimitExceededException when the SDK key exceeds its rate limit', async () => {
      const { service, checkRateLimit } = makeService(validFields);

      checkRateLimit.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetAt: 1730000060,
      });

      const evaluateSpy = jest.spyOn(service, 'evaluate').mockResolvedValue({
        value: true,
        reason: 'default-value',
      });

      await expect(
        service.evaluateAuthenticated('feature-a', {}, ENV_ID, authorization),
      ).rejects.toBeInstanceOf(RateLimitExceededException);

      expect(checkRateLimit).toHaveBeenCalledTimes(1);
      expect(evaluateSpy).not.toHaveBeenCalled();
    });

    it('evaluates a batch with one authentication and one rate limit check', async () => {
      const { service, checkRateLimit, redisClient, getObject } =
        makeService(validFields);

      const context: EvaluationContext = { country: 'US' };

      const result = await service.batchEvaluateAuthenticated(
        ['feature-a', 'feature-a'],
        context,
        ENV_ID,
        authorization,
      );

      expect(result.results).toEqual({
        'feature-a': {
          value: true,
          reason: 'rule-match',
          ruleId: '01934f2a-7b3c-7abc-8def-0123456789ac',
        },
      });

      expect(result.rateLimitInfo).toEqual({
        limit: 100,
        remaining: 99,
        resetAt: 1730000000,
      });

      expect(context.keyVersion).toBe(7);
      expect(checkRateLimit).toHaveBeenCalledTimes(1);

      expect(redisClient.get).toHaveBeenCalledTimes(2);
      expect(redisClient.get).toHaveBeenCalledWith(`active-snapshot:${ENV_ID}`);

      expect(getObject).toHaveBeenCalledTimes(1);
      expect(getObject).toHaveBeenCalledWith(STORAGE_KEY);
    });

    it('rejects the entire batch when at least one flag key is unknown', async () => {
      const { service, checkRateLimit, getObject } = makeService(validFields);

      await expect(
        service.batchEvaluateAuthenticated(
          ['feature-a', 'unknown-flag'],
          { country: 'US' },
          ENV_ID,
          authorization,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(checkRateLimit).toHaveBeenCalledTimes(1);
      expect(getObject).toHaveBeenCalledTimes(1);
    });

    it('rejects batch evaluation when the SDK key exceeds its rate limit', async () => {
      const { service, checkRateLimit, getObject } = makeService(validFields);

      checkRateLimit.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetAt: 1730000060,
      });

      await expect(
        service.batchEvaluateAuthenticated(
          ['feature-a'],
          { country: 'US' },
          ENV_ID,
          authorization,
        ),
      ).rejects.toBeInstanceOf(RateLimitExceededException);

      expect(checkRateLimit).toHaveBeenCalledTimes(1);
      expect(getObject).not.toHaveBeenCalled();
    });
  });

  describe('resolveSdkKey', () => {
    it('accepts a valid organization-scoped key', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });
    it('accepts a key without an expiration date', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        expiresAt: null,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });

    it('accepts a key with a future expiration date', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        expiresAt: '2099-01-01T12:00:00.000Z',
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });

    it('rejects an expired SDK key', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        expiresAt: '2020-01-01T12:00:00.000Z',
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });
    it('fails closed when SDK key expiration metadata is malformed', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        expiresAt: 'invalid-date',
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ServiceUnavailableException);
    });
    it('rejects a revoked SDK key', async () => {
      const { service } = makeService(
        {
          secretHash: hashSecret(VALID_SECRET),
          projectId: null,
          environmentId: null,
          organizationId: '',
          version: '1',
        },
        { revoked: 1 },
      );

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects SDK key resolution until Redis reconciliation is complete', async () => {
      const { service } = makeService(
        {
          secretHash: hashSecret(VALID_SECRET),
          projectId: null,
          environmentId: null,
          organizationId: '',
          version: '1',
        },
        { reconciliationComplete: '0' },
      );

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('throws ServiceUnavailableException when Redis is not ready', async () => {
      const { service } = makeService(
        {
          secretHash: hashSecret(VALID_SECRET),
          projectId: null,
          environmentId: null,
          organizationId: '',
          version: '1',
        },
        { redisStatus: 'connecting' },
      );

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('rejects an organization-scoped key only when its secret is invalid', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: '',
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, INVALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('accepts a valid environment-scoped key for its matching environment', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: PROJECT_ID,
        environmentId: ENV_ID,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });

    it('rejects a secret that does not match the stored hash', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: '',
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, INVALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects a key that does not exist in Redis', async () => {
      const { service } = makeService({
        secretHash: null,
        projectId: null,
        environmentId: null,
        organizationId: null,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an environment-scoped key used with a different environment', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: PROJECT_ID,
        environmentId: '01934f2a-7b3c-7abc-8def-0123456789ad',
        organizationId: PROJECT_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects a malformed stored hash instead of comparing unequal-length buffers', async () => {
      const { service } = makeService({
        secretHash: 'not-a-valid-sha256-hash',
        projectId: null,
        environmentId: null,
        organizationId: null,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('reads SDK key data from the Redis hash for the requested keyId', async () => {
      const { service, hget } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID);

      expect(hget).toHaveBeenCalledWith(REDIS_KEY, 'secretHash');
      expect(hget).toHaveBeenCalledWith(REDIS_KEY, 'projectId');
      expect(hget).toHaveBeenCalledWith(REDIS_KEY, 'environmentId');
      expect(hget).toHaveBeenCalledWith(REDIS_KEY, 'organizationId');
    });

    it('rejects key when environment ownership metadata is missing', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: null,
        version: '1',
      });

      const redisClient = service['redisService'].getClient();
      jest.spyOn(redisClient, 'hgetall').mockResolvedValueOnce({});

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('accepts organization-scoped key with valid ownership metadata', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: null,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });

    it('rejects project-scoped key from another project in the same organization', async () => {
      const { service } = makeService(
        {
          secretHash: hashSecret(VALID_SECRET),
          projectId: 'another-project',
          environmentId: null,
          organizationId: ORGANIZATION_ID,
          version: '1',
        },
        {
          environmentOwnership: {
            organizationId: ORGANIZATION_ID,
            projectId: PROJECT_ID,
          },
        },
      );
      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ForbiddenException);
    });
    it('rejects SDK key with incomplete environment scope metadata', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: null,
        environmentId: ENV_ID,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ServiceUnavailableException);
    });
    it('accepts environment-scoped key with matching environment', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: PROJECT_ID,
        environmentId: ENV_ID,
        organizationId: ORGANIZATION_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).resolves.toEqual({ organizationId: ORGANIZATION_ID });
    });

    it('rejects environment-scoped key with mismatched environment', async () => {
      const { service } = makeService({
        secretHash: hashSecret(VALID_SECRET),
        projectId: PROJECT_ID,
        environmentId: '01934f2a-7b3c-7abc-8def-0123456789ad',
        organizationId: PROJECT_ID,
        version: '1',
      });

      await expect(
        service.resolveSdkKey(SDK_KEY_ID, VALID_SECRET, ENV_ID),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
