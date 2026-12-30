import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { createHmac } from 'crypto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SdkKeyService } from '../src/sdk-key/sdk-key.service';
import { type PrismaService } from 'src/platform/database/prisma.service';
import { type AppEnv } from 'src/platform/config/env.schema';

const ORG_ID = '01934f2a-7b3c-7abc-8def-0123456789ab';
const OTHER_ORG_ID = '01934f2a-7b3c-7abc-8def-0123456789af';
const USER_ID = '01934f2a-7b3c-7abc-8def-0123456789ac';
const PROJECT_ID = '01934f2a-7b3c-7abc-8def-0123456789ad';
const ENVIRONMENT_ID = '01934f2a-7b3c-7abc-8def-0123456789ae';
const PEPPER = 'a'.repeat(32);

type MockFunction<T extends (...args: never[]) => unknown> = jest.Mock<T>;

function mockFn<
  T extends (...args: never[]) => unknown = () => Promise<unknown>,
>(implementation?: T): MockFunction<T> {
  return jest.fn<T>(implementation);
}

type KeyRecord = {
  id: string;
  keyId: string;
  organizationId: string;
  projectId: string | null;
  environmentId: string | null;
  secretHash: string;
  version: number;
  createdByUserId: string;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type OutboxRecord = {
  id: string;
  keyId: string;
  event: string;
  payload: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  version: number;
};

function makeKey(overrides: Partial<KeyRecord> = {}): KeyRecord {
  const now = new Date('2026-11-26T12:00:00.000Z');

  return {
    id: 'internal-key-id',
    keyId: 'sk_existing',
    organizationId: ORG_ID,
    projectId: null,
    environmentId: null,
    secretHash: 'a'.repeat(64),
    version: 1,
    createdByUserId: USER_ID,
    revokedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeOutbox(data: Record<string, unknown>, id: string): OutboxRecord {
  return {
    id,
    keyId: String(data.keyId),
    event: String(data.event),
    payload: String(data.payload),
    status: String(data.status),
    attempts: Number(data.attempts),
    maxAttempts: Number(data.maxAttempts),
    version: Number(data.version),
  };
}

function makeService() {
  const transactionClient = {
    sdkKey: {
      create: mockFn(({ data }: { data: Record<string, unknown> }) =>
        makeKey({
          ...data,
          id: String(data.id),
          keyId: String(data.keyId),
          organizationId: String(data.organizationId),
          projectId: (data.projectId as string | null | undefined) ?? null,
          environmentId:
            (data.environmentId as string | null | undefined) ?? null,
          secretHash: String(data.secretHash),
          version: Number(data.version),
          createdByUserId: String(data.createdByUserId),
        }),
      ),
      update: mockFn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<KeyRecord>;
        }) => makeKey({ id: where.id, ...data }),
      ),
      updateMany: mockFn().mockResolvedValue({ count: 1 }),
    },
    project: {
      findFirst: mockFn().mockResolvedValue({ id: PROJECT_ID }),
    },
    environment: {
      findFirst: mockFn().mockResolvedValue({ id: ENVIRONMENT_ID }),
    },
    auditLog: {
      create: mockFn(({ data }: { data: Record<string, unknown> }) => ({
        id: 'audit-log-id',
        organizationId: String(data.organizationId),
        actorUserId: String(data.actorUserId),
        actorLabel: String(data.actorLabel),
        action: String(data.action),
        targetType: String(data.targetType),
        targetId: String(data.targetId),
        metadata: data.metadata,
      })),
    },
    sdkKeyOutbox: {
      create: mockFn(({ data }: { data: Record<string, unknown> }) =>
        makeOutbox(data, `outbox-${Math.random()}`),
      ),
    },
  };

  const prismaMock = {
    $transaction: mockFn(
      <T>(callback: (tx: typeof transactionClient) => Promise<T>) =>
        callback(transactionClient),
    ),
    membership: {
      findMany: mockFn().mockResolvedValue([{ organizationId: ORG_ID }]),
    },
    sdkKey: {
      findMany: mockFn().mockResolvedValue([
        makeKey({
          id: 'org-key-id',
          keyId: 'sk_org_key',
          projectId: null,
          environmentId: null,
        }),
      ]),
      findFirst: mockFn().mockResolvedValue(makeKey()),
    },
  };

  const env = {
    SDK_KEY_PEPPER: PEPPER,
  } as AppEnv;

  const service = new SdkKeyService(
    prismaMock as unknown as PrismaService,
    env,
  );

  return {
    service,
    prismaMock,
    transactionClient,
  };
}

describe('SdkKeyService', () => {
  let context: ReturnType<typeof makeService>;

  beforeEach(() => {
    context = makeService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('createKey', () => {
    it('generates a public key ID and secret with the expected formats', async () => {
      const result = await context.service.createKey(ORG_ID, USER_ID);

      expect(result.keyId).toMatch(/^sk_[0-9a-f]{32}$/);
      expect(result.secret).toMatch(/^[0-9a-f]{64}$/);
      expect(result.version).toBe(1);
    });

    it('persists the key and a CREATE outbox event in one transaction', async () => {
      const result = await context.service.createKey(ORG_ID, USER_ID);

      expect(context.prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(context.transactionClient.sdkKey.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: ORG_ID,
          keyId: result.keyId,
          createdByUserId: USER_ID,
          version: 1,
        }),
      });

      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).toHaveBeenCalledWith({
        data: expect.objectContaining({
          event: 'CREATE',
          status: 'PENDING',
          attempts: 0,
          maxAttempts: 3,
          version: 1,
        }),
      });

      const outboxCall =
        context.transactionClient.sdkKeyOutbox.create.mock.calls[0];
      expect(outboxCall).toBeDefined();

      const payload = outboxCall?.[0].data.payload as {
        keyId: string;
        organizationId: string;
        projectId: string | null;
        environmentId: string | null;
        secretHash: string;
        version: number;
      };

      expect(payload).toEqual(
        expect.objectContaining({
          keyId: result.keyId,
          organizationId: ORG_ID,
          projectId: null,
          environmentId: null,
          version: 1,
          secretHash: createHmac('sha256', PEPPER)
            .update(result.secret)
            .digest('hex'),
        }),
      );
      expect(payload.secretHash).not.toBe(result.secret);
    });

    it('validates project and environment ownership before creating the key', async () => {
      await context.service.createKey(
        ORG_ID,
        USER_ID,
        PROJECT_ID,
        ENVIRONMENT_ID,
      );

      expect(context.transactionClient.project.findFirst).toHaveBeenCalledWith({
        where: { id: PROJECT_ID, organizationId: ORG_ID },
        select: { id: true },
      });

      expect(
        context.transactionClient.environment.findFirst,
      ).toHaveBeenCalledWith({
        where: {
          id: ENVIRONMENT_ID,
          organizationId: ORG_ID,
          projectId: PROJECT_ID,
        },
        select: { id: true },
      });

      expect(context.transactionClient.sdkKey.create).toHaveBeenCalledTimes(1);
    });

    it('rejects environment-scoped keys without a project', async () => {
      await expect(
        context.service.createKey(ORG_ID, USER_ID, undefined, ENVIRONMENT_ID),
      ).rejects.toThrow(BadRequestException);

      expect(context.transactionClient.sdkKey.create).not.toHaveBeenCalled();
    });

    it('rejects a project that does not belong to the organization', async () => {
      context.transactionClient.project.findFirst.mockResolvedValueOnce(null);

      await expect(
        context.service.createKey(ORG_ID, USER_ID, PROJECT_ID),
      ).rejects.toThrow(NotFoundException);

      expect(context.transactionClient.sdkKey.create).not.toHaveBeenCalled();
    });

    it('rejects an environment that does not belong to the project and organization', async () => {
      context.transactionClient.environment.findFirst.mockResolvedValueOnce(
        null,
      );

      await expect(
        context.service.createKey(ORG_ID, USER_ID, PROJECT_ID, ENVIRONMENT_ID),
      ).rejects.toThrow(NotFoundException);

      expect(context.transactionClient.sdkKey.create).not.toHaveBeenCalled();
    });

    it('persists project and environment scope when supplied', async () => {
      await context.service.createKey(
        ORG_ID,
        USER_ID,
        PROJECT_ID,
        ENVIRONMENT_ID,
      );

      expect(context.transactionClient.sdkKey.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: ORG_ID,
          projectId: PROJECT_ID,
          environmentId: ENVIRONMENT_ID,
          createdByUserId: USER_ID,
        }),
      });
    });
  });

  describe('listKeys', () => {
    it('returns organization-scoped keys for organizations the user belongs to', async () => {
      const result = await context.service.listKeys(USER_ID, ORG_ID);

      expect(context.prismaMock.membership.findMany).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        select: { organizationId: true },
      });

      expect(context.prismaMock.sdkKey.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: { in: [ORG_ID] } },
          orderBy: { createdAt: 'desc' },
        }),
      );

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(
        expect.objectContaining({
          id: 'org-key-id',
          keyId: 'sk_org_key',
          scope: 'organization',
          organizationId: ORG_ID,
          version: 1,
          isActive: true,
        }),
      );
      expect(result[0]).not.toHaveProperty('secretHash');
    });

    it('filters by project and environment when those filters are supplied', async () => {
      await context.service.listKeys(
        USER_ID,
        ORG_ID,
        PROJECT_ID,
        ENVIRONMENT_ID,
      );

      expect(context.prismaMock.sdkKey.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId: { in: [ORG_ID] },
            projectId: PROJECT_ID,
            environmentId: ENVIRONMENT_ID,
          },
        }),
      );
    });

    it('returns no keys when the user has no organization memberships', async () => {
      context.prismaMock.membership.findMany.mockResolvedValueOnce([]);
      context.prismaMock.sdkKey.findMany.mockResolvedValueOnce([]);

      const result = await context.service.listKeys(USER_ID);

      expect(result).toEqual([]);
      expect(context.prismaMock.sdkKey.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: { in: [] } },
        }),
      );
    });

    it('marks revoked keys as inactive', async () => {
      context.prismaMock.sdkKey.findMany.mockResolvedValueOnce([
        makeKey({
          id: 'revoked-key-id',
          keyId: 'sk_revoked',
          revokedAt: new Date('2026-11-25T10:00:00.000Z'),
        }),
      ]);

      const result = await context.service.listKeys(USER_ID, ORG_ID);

      expect(result[0]?.isActive).toBe(false);
    });

    it('classifies a project-only key as project-scoped', async () => {
      context.prismaMock.sdkKey.findMany.mockResolvedValueOnce([
        makeKey({
          id: 'project-key-id',
          keyId: 'sk_project',
          projectId: PROJECT_ID,
          environmentId: null,
        }),
      ]);

      const result = await context.service.listKeys(USER_ID, ORG_ID);

      expect(result[0]?.scope).toBe('project');
    });
  });

  describe('rotateKey', () => {
    const currentKey = makeKey({
      id: 'old-internal-id',
      keyId: 'sk_before_rotation',
      version: 4,
    });

    beforeEach(() => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValue(currentKey);
    });

    it('looks up the key within the specified organization', async () => {
      await context.service.rotateKey(currentKey.keyId, ORG_ID, USER_ID);

      expect(context.prismaMock.sdkKey.findFirst).toHaveBeenCalledWith({
        where: {
          keyId: currentKey.keyId,
          organizationId: ORG_ID,
        },
      });
    });

    it('throws when another request has already modified the key', async () => {
      context.transactionClient.sdkKey.updateMany.mockResolvedValueOnce({
        count: 0,
      });

      await expect(
        context.service.rotateKey(currentKey.keyId, ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);

      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).not.toHaveBeenCalled();
    });

    it('creates a new key ID and secret with the next version', async () => {
      const result = await context.service.rotateKey(
        currentKey.keyId,
        ORG_ID,
        USER_ID,
      );

      expect(result.newKeyId).toMatch(/^sk_[0-9a-f]{32}$/);
      expect(result.newKeyId).not.toBe(currentKey.keyId);
      expect(result.newSecret).toMatch(/^[0-9a-f]{64}$/);
      expect(result.newVersion).toBe(5);
    });

    it('revokes the old key and creates the replacement in one transaction', async () => {
      await context.service.rotateKey(currentKey.keyId, ORG_ID, USER_ID);

      expect(context.transactionClient.sdkKey.updateMany).toHaveBeenCalledWith({
        where: {
          id: currentKey.id,
          version: currentKey.version,
          revokedAt: null,
        },
        data: {
          revokedAt: expect.any(Date),
        },
      });

      expect(context.transactionClient.sdkKey.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: currentKey.organizationId,
          projectId: currentKey.projectId,
          environmentId: currentKey.environmentId,
          createdByUserId: USER_ID,
          version: currentKey.version + 1,
        }),
      });

      expect(context.prismaMock.$transaction).toHaveBeenCalledTimes(1);
    });

    it('creates REVOKE and ACTIVATE outbox events for the rotation', async () => {
      await context.service.rotateKey(currentKey.keyId, ORG_ID, USER_ID);

      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).toHaveBeenCalledTimes(2);

      const events =
        context.transactionClient.sdkKeyOutbox.create.mock.calls.map(
          ([call]) => ({
            event: call.data.event,
            payload: call.data.payload as Record<string, unknown>,
          }),
        );

      expect(events[0]?.event).toBe('REVOKE');
      expect(events[1]?.event).toBe('ACTIVATE');
      expect(events[1]?.payload.newKeyId).toMatch(/^sk_[0-9a-f]{32}$/);
      expect(events[1]?.payload.newSecretHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('throws NotFoundException when the key does not exist in the organization', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      await expect(
        context.service.rotateKey('sk_missing', ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('does not rotate a key belonging to another organization', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      await expect(
        context.service.rotateKey(currentKey.keyId, OTHER_ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);

      expect(
        context.transactionClient.sdkKey.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the key is already revoked', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(
        makeKey({ revokedAt: new Date() }),
      );

      await expect(
        context.service.rotateKey('sk_revoked', ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('revokeKey', () => {
    const activeKey = makeKey({
      id: 'key-to-revoke',
      keyId: 'sk_revoke_me',
    });

    beforeEach(() => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValue(activeKey);
    });

    it('looks up the key within the specified organization', async () => {
      await context.service.revokeKey(activeKey.keyId, ORG_ID, USER_ID);

      expect(context.prismaMock.sdkKey.findFirst).toHaveBeenCalledWith({
        where: {
          keyId: activeKey.keyId,
          organizationId: ORG_ID,
        },
      });
    });

    it('returns success false when another request has already modified the key', async () => {
      context.transactionClient.sdkKey.updateMany.mockResolvedValueOnce({
        count: 0,
      });

      const result = await context.service.revokeKey(
        activeKey.keyId,
        ORG_ID,
        USER_ID,
      );

      expect(result).toEqual({ success: false });
      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).not.toHaveBeenCalled();
    });

    it('sets revokedAt and creates a REVOKE outbox event transactionally', async () => {
      const result = await context.service.revokeKey(
        activeKey.keyId,
        ORG_ID,
        USER_ID,
      );

      expect(result).toEqual({ success: true });

      expect(context.transactionClient.sdkKey.updateMany).toHaveBeenCalledWith({
        where: {
          id: activeKey.id,
          version: activeKey.version,
          revokedAt: null,
        },
        data: {
          revokedAt: expect.any(Date),
        },
      });

      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).toHaveBeenCalledWith({
        data: expect.objectContaining({
          keyId: activeKey.id,
          event: 'REVOKE',
          status: 'PENDING',
          attempts: 0,
          maxAttempts: 3,
          version: 2,
        }),
      });

      expect(context.transactionClient.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'SDK_KEY_REVOKE',
            actorUserId: USER_ID,
            organizationId: ORG_ID,
          }),
        }),
      );
    });

    it('returns success false when the key does not exist in the organization', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      const result = await context.service.revokeKey(
        'sk_missing',
        ORG_ID,
        USER_ID,
      );

      expect(result).toEqual({ success: false });
      expect(context.prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('does not revoke a key belonging to another organization', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      const result = await context.service.revokeKey(
        activeKey.keyId,
        OTHER_ORG_ID,
        USER_ID,
      );

      expect(result).toEqual({ success: false });
      expect(
        context.transactionClient.sdkKey.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('returns success false when the key is already revoked', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(
        makeKey({ revokedAt: new Date() }),
      );

      const result = await context.service.revokeKey(
        'sk_already_revoked',
        ORG_ID,
        USER_ID,
      );

      expect(result).toEqual({ success: false });
      expect(context.prismaMock.$transaction).not.toHaveBeenCalled();
      expect(
        context.transactionClient.sdkKeyOutbox.create,
      ).not.toHaveBeenCalled();
    });
  });

  describe('getKey', () => {
    it('looks up the key within the specified organization', async () => {
      await context.service.getKey('sk_metadata', ORG_ID);

      expect(context.prismaMock.sdkKey.findFirst).toHaveBeenCalledWith({
        where: {
          keyId: 'sk_metadata',
          organizationId: ORG_ID,
        },
        select: {
          id: true,
          keyId: true,
          organizationId: true,
          projectId: true,
          environmentId: true,
          version: true,
          revokedAt: true,
          expiresAt: true,
        },
      });
    });

    it('returns key metadata without exposing the secret hash', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(
        makeKey({
          id: 'metadata-key-id',
          keyId: 'sk_metadata',
          projectId: PROJECT_ID,
          environmentId: ENVIRONMENT_ID,
        }),
      );

      const result = await context.service.getKey('sk_metadata', ORG_ID);

      expect(result).toEqual({
        id: 'metadata-key-id',
        keyId: 'sk_metadata',
        scope: 'environment',
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        environmentId: ENVIRONMENT_ID,
        version: 1,
        isActive: true,
        expiresAt: undefined,
      });

      expect(result).not.toHaveProperty('secretHash');
    });

    it('classifies a project-only key as project-scoped', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(
        makeKey({
          projectId: PROJECT_ID,
          environmentId: null,
        }),
      );

      const result = await context.service.getKey('sk_project', ORG_ID);

      expect(result.scope).toBe('project');
    });

    it('throws NotFoundException when the key does not exist', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      await expect(
        context.service.getKey('sk_missing', ORG_ID),
      ).rejects.toThrow('SDK key not found');
    });

    it('does not return a key belonging to another organization', async () => {
      context.prismaMock.sdkKey.findFirst.mockResolvedValueOnce(null);

      await expect(
        context.service.getKey('sk_metadata', OTHER_ORG_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
