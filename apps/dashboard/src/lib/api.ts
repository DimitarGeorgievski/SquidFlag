import axios from 'axios';
import type {
  AuthMeResponse,
  AuthResponse,
  AuthResult,
  AuthUser,
  RefreshOutcome,
} from '../types/auth';
import { axiosClient } from './axiosClient';

const getApiBase = (): string => {
  const apiUrl = window.__SQUIDFLAG_CONFIG__?.apiUrl;

  if (!apiUrl) {
    throw new Error('Dashboard runtime API_URL is not configured');
  }

  return apiUrl;
};

const getStatus = (error: unknown): number | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  return error.response?.status;
};

const isAuthUser = (value: unknown): value is AuthUser => {
  if (typeof value !== 'object' || value === null) return false;

  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'email' in value &&
    typeof value.email === 'string'
  );
};

const isAuthMeResponse = (value: unknown): value is AuthMeResponse => {
  if (typeof value !== 'object' || value === null) return false;

  return (
    'user' in value &&
    isAuthUser(value.user) &&
    'memberships' in value &&
    Array.isArray(value.memberships) &&
    value.memberships.every(
      (membership) =>
        typeof membership === 'object' &&
        membership !== null &&
        'organizationId' in membership &&
        typeof membership.organizationId === 'string' &&
        'organizationName' in membership &&
        typeof membership.organizationName === 'string' &&
        'organizationSlug' in membership &&
        typeof membership.organizationSlug === 'string' &&
        'role' in membership &&
        ['OWNER', 'ADMIN', 'EDITOR', 'VIEWER'].includes(String(membership.role)),
    )
  );
};

const getUserResult = (value: unknown): AuthResult => {
  if (!isAuthUser(value)) {
    return { kind: 'unauthenticated', reason: 'invalid-user' };
  }

  return {
    kind: 'success',
    user: value,
    memberships: [],
  };
};

const getCurrentUserResult = (value: unknown): AuthResult => {
  if (!isAuthMeResponse(value)) {
    return { kind: 'error', reason: 'invalid-auth-response' };
  }

  return {
    kind: 'success',
    user: value.user,
    memberships: value.memberships,
  };
};

const getApiError = (error: unknown): AuthResult => {
  const status = getStatus(error);

  if (status === undefined) {
    return { kind: 'error', reason: 'network-error' };
  }

  if (status >= 500) {
    return { kind: 'error', reason: 'api-unavailable: 5xx' };
  }

  if (status === 401) {
    return { kind: 'unauthenticated', reason: 'not-authenticated' };
  }

  return { kind: 'error', reason: 'unexpected-response' };
};

async function refreshRotation(): Promise<RefreshOutcome> {
  try {
    await axiosClient.post(`${getApiBase()}/auth/refresh`);

    return { kind: 'success' };
  } catch (error) {
    const status = getStatus(error);

    if (status === 401 || status === 403 || status === 409) {
      return {
        kind: 'unauthenticated',
        reason: 'refresh-token-invalid',
      };
    }

    if (status !== undefined && status >= 500) {
      return { kind: '5xx', statusCode: status };
    }

    return { kind: 'network-error' };
  }
}

async function requestCurrentUser(): Promise<AuthResult> {
  try {
    const response = await axiosClient.get<AuthMeResponse>(`${getApiBase()}/auth/me`);

    return getCurrentUserResult(response.data);
  } catch (error) {
    return getApiError(error);
  }
}

async function recoverSession(): Promise<AuthResult> {
  const recheck = await requestCurrentUser();

  if (recheck.kind !== 'unauthenticated') {
    return recheck;
  }

  if (recheck.reason !== 'not-authenticated') {
    return recheck;
  }

  const refresh = await refreshRotation();

  if (refresh.kind === 'unauthenticated') {
    return {
      kind: 'unauthenticated',
      reason: refresh.reason,
    };
  }

  if (refresh.kind === '5xx') {
    return {
      kind: 'error',
      reason: 'api-unavailable: 5xx',
    };
  }

  if (refresh.kind === 'network-error') {
    return {
      kind: 'error',
      reason: 'network-error',
    };
  }

  return requestCurrentUser();
}

async function apiMe(): Promise<AuthResult> {
  const initial = await requestCurrentUser();

  if (initial.kind !== 'unauthenticated') {
    return initial;
  }

  if (initial.reason !== 'not-authenticated') {
    return initial;
  }

  if (typeof navigator === 'undefined' || !('locks' in navigator)) {
    return {
      kind: 'coordination-error',
      reason: 'locks-unavailable',
    };
  }

  try {
    return await navigator.locks.request('squidflag-auth', async (): Promise<AuthResult> =>
      recoverSession(),
    );
  } catch (error) {
    return {
      kind: 'coordination-error',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

async function login(email: string, password: string): Promise<AuthResult> {
  try {
    const response = await axiosClient.post<AuthResponse>(`${getApiBase()}/auth/login`, {
      email,
      password,
    });

    return getUserResult(response.data?.user);
  } catch (error) {
    return getApiError(error);
  }
}

async function logout(): Promise<void> {
  await axiosClient.post(`${getApiBase()}/auth/logout`);
}

async function register(email: string, password: string): Promise<AuthResult> {
  try {
    const response = await axiosClient.post<AuthResponse>(`${getApiBase()}/auth/register`, {
      email,
      password,
    });

    return getUserResult(response.data?.user);
  } catch (error) {
    const status = getStatus(error);

    if (status === 409) {
      return { kind: 'error', reason: 'already-exists' };
    }

    if (status !== undefined && status >= 500) {
      return { kind: 'error', reason: 'api-unavailable: 5xx' };
    }

    if (status === undefined) {
      return { kind: 'error', reason: 'network-error' };
    }

    if (status === 401 || status === 403) {
      return {
        kind: 'unauthenticated',
        reason: 'not-authenticated',
      };
    }

    return { kind: 'error', reason: 'unexpected-response' };
  }
}

export { refreshRotation, apiMe, login, register, logout };
