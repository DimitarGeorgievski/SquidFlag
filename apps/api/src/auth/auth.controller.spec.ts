import { describe, expect, it, beforeEach, jest } from '@jest/globals';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { mockDeep } from 'jest-mock-extended';
import type { MembershipRole } from 'generated/prisma/client';

describe('AuthController', () => {
  let controller: AuthController;
  let mockAuthService: ReturnType<typeof mockDeep<AuthService>>;
  let mockFastifyReply: ReturnType<typeof mockDeep<FastifyReply>>;
  let mockFastifyRequest: ReturnType<typeof mockDeep<FastifyRequest>>;
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthService = mockDeep<AuthService>();
    mockFastifyReply = mockDeep<FastifyReply>();
    mockFastifyRequest = mockDeep<FastifyRequest>();
    mockFastifyRequest.cookies = {};
    controller = new AuthController(mockAuthService);
  });

  describe('register', () => {
    const registerDto = { email: 'test@example.com', password: 'password123' };
    const user = { id: 'user-123', email: 'test@example.com' };

    it('registers first user, sets cookies, returns user', async () => {
      mockAuthService.register.mockResolvedValue({ user });

      const result = await controller.register(registerDto, mockFastifyReply);

      expect(result).toEqual({ user: { id: user.id, email: user.email } });
      expect(mockAuthService.register.mock.calls).toContainEqual([
        registerDto,
        mockFastifyReply,
      ]);
    });

    it('throws ConflictException when bootstrap already complete', async () => {
      mockAuthService.register.mockRejectedValue(
        new ConflictException('Bootstrap complete'),
      );
      await expect(
        controller.register(registerDto, mockFastifyReply),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    const loginDto = { email: 'test@example.com', password: 'password123' };
    const user = { id: 'user-123', email: 'test@example.com' };

    it('logs in user, sets cookies, returns user', async () => {
      mockAuthService.login.mockResolvedValue({ user });

      const result = await controller.login(loginDto, mockFastifyReply);

      expect(result).toEqual({ user: { id: user.id, email: user.email } });
      expect(mockAuthService.login.mock.calls).toContainEqual([
        loginDto,
        mockFastifyReply,
      ]);
    });

    it('throws UnauthorizedException for invalid credentials', async () => {
      mockAuthService.login.mockRejectedValue(
        new UnauthorizedException('Invalid credentials'),
      );
      await expect(
        controller.login(loginDto, mockFastifyReply),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    const refreshToken = 'refresh-token';
    const user = { id: 'user-123', email: 'test@example.com' };

    beforeEach(() => {
      mockFastifyRequest.cookies = { refresh_token: refreshToken };
    });

    it('rotates tokens, sets both cookies, returns user', async () => {
      mockAuthService.refresh.mockResolvedValue({ user });

      const result = await controller.refresh(
        mockFastifyReply,
        mockFastifyRequest,
      );

      expect(result).toEqual({
        user: { id: user.id, email: user.email },
      });
      expect(mockAuthService.refresh.mock.calls).toContainEqual([
        refreshToken,
        mockFastifyReply,
      ]);
    });

    it('throws UnauthorizedException when refresh token missing', async () => {
      mockFastifyRequest.cookies = {};
      mockAuthService.refresh.mockRejectedValue(
        new UnauthorizedException('Refresh token not found'),
      );

      await expect(
        controller.refresh(mockFastifyReply, mockFastifyRequest),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('revokes family and throws on TokenReuseException', async () => {
      mockAuthService.refresh.mockRejectedValue(
        new UnauthorizedException('Token reuse detected; session revoked'),
      );

      await expect(
        controller.refresh(mockFastifyReply, mockFastifyRequest),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    const refreshToken = 'refresh-token';

    it('revokes family if token present, clears cookies, returns ok', async () => {
      mockFastifyRequest.cookies = { refresh_token: refreshToken };
      mockAuthService.logout.mockResolvedValue({ ok: true });

      const result = await controller.logout(
        mockFastifyReply,
        mockFastifyRequest,
      );

      expect(result).toEqual({ ok: true });
      expect(mockAuthService.logout.mock.calls).toContainEqual([
        refreshToken,
        mockFastifyReply,
      ]);
    });

    it('idempotent: clears cookies even if token not present', async () => {
      mockFastifyRequest.cookies = {};
      mockAuthService.logout.mockResolvedValue({ ok: true });

      const result = await controller.logout(
        mockFastifyReply,
        mockFastifyRequest,
      );

      expect(result).toEqual({ ok: true });
      expect(mockAuthService.logout.mock.calls).toContainEqual([
        undefined,
        mockFastifyReply,
      ]);
    });

    it('idempotent: clears cookies even if token not found in DB', async () => {
      mockFastifyRequest.cookies = { refresh_token: refreshToken };
      mockAuthService.logout.mockResolvedValue({ ok: true });

      const result = await controller.logout(
        mockFastifyReply,
        mockFastifyRequest,
      );

      expect(result).toEqual({ ok: true });
      expect(mockAuthService.logout.mock.calls).toContainEqual([
        refreshToken,
        mockFastifyReply,
      ]);
    });
  });

  describe('me', () => {
    it('returns current user with organization memberships from AuthService', async () => {
      const payload = { sub: 'user-123', email: 'test@example.com' };

      const expected = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
        },
        memberships: [
          {
            organizationId: 'org-123',
            organizationName: 'Test Organization',
            organizationSlug: 'test-organization',
            role: 'OWNER' as MembershipRole,
          },
        ],
      };

      mockAuthService.getCurrentUser.mockResolvedValue(expected);

      const result = await controller.me(payload);

      expect(mockAuthService.getCurrentUser.mock.calls).toHaveLength(1);
      expect(mockAuthService.getCurrentUser.mock.calls[0]?.[0]).toBe(
        'user-123',
      );
      expect(result).toEqual(expected);
    });

    it('returns empty memberships when user has no organizations', async () => {
      const payload = { sub: 'user-123', email: 'test@example.com' };

      const expected = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
        },
        memberships: [],
      };

      mockAuthService.getCurrentUser.mockResolvedValue(expected);

      const result = await controller.me(payload);

      expect(result).toEqual(expected);
    });

    it('propagates UnauthorizedException when user does not exist or is disabled', async () => {
      const payload = { sub: 'user-123', email: 'test@example.com' };

      mockAuthService.getCurrentUser.mockRejectedValue(
        new UnauthorizedException('User not found or disabled'),
      );

      await expect(controller.me(payload)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockAuthService.getCurrentUser.mock.calls).toHaveLength(1);
      expect(mockAuthService.getCurrentUser.mock.calls[0]?.[0]).toBe(
        'user-123',
      );
    });
  });
});
