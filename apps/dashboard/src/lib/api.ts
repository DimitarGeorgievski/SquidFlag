import type { AuthResponse, AuthResult, AuthUser, RefreshOutcome } from '../types/auth';

const getApiBase = (): string => {
  const apiUrl = window.__SQUIDFLAG_CONFIG__?.apiUrl;

  if (!apiUrl) {
    throw new Error('Dashboard runtime API_URL is not configured');
  }

  return apiUrl;
};
async function refreshRotation(): Promise<RefreshOutcome> {
  try {
    const res = await fetch(`${getApiBase()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });

    if (res.ok) return { kind: 'success' };
    if (res.status >= 500) return { kind: '5xx', statusCode: res.status };
    if (res.status === 401 || res.status === 403) {
      return { kind: 'unauthenticated', reason: 'refresh-token-invalid' };
    }
    return { kind: 'network-error' };
  } catch {
    return { kind: 'network-error' };
  }
}

async function apiMe(): Promise<AuthResult> {
  try {
    const response = await fetch(`${getApiBase()}/auth/me`, {
      credentials: 'include',
    });

    if (response.ok) {
      const user = (await response.json()) as AuthUser;

      if (user) return { kind: 'success', user };
      return { kind: 'unauthenticated', reason: 'invalid-user' };
    }

    if (response.status === 401) {
      if (typeof navigator !== 'undefined' && 'locks' in navigator) {
        try {
          return await navigator.locks.request('squidflag-auth', async (): Promise<AuthResult> => {
            const recheck = await fetch(`${getApiBase()}/auth/me`, {
              credentials: 'include',
            });

            if (recheck.ok) {
              const user = (await recheck.json()) as AuthUser;

              if (user) return { kind: 'success', user };
              return { kind: 'unauthenticated', reason: 'invalid-user' };
            }

            if (recheck.status === 401) {
              const refresh = await refreshRotation();

              if (refresh.kind === 'success') {
                const retry = await fetch(`${getApiBase()}/auth/me`, {
                  credentials: 'include',
                });

                if (retry.ok) {
                  const user = (await retry.json()) as AuthUser;

                  if (user) return { kind: 'success', user };
                  return { kind: 'unauthenticated', reason: 'invalid-user' };
                }

                if (retry.status >= 500) {
                  return { kind: 'error', reason: 'api-unavailable: 5xx' };
                }

                if (!retry.ok) {
                  return { kind: 'error', reason: 'network-error' };
                }

                return { kind: 'unauthenticated', reason: 'invalid-user' };
              }

              if (refresh.kind === 'unauthenticated') {
                return { kind: 'unauthenticated', reason: refresh.reason };
              }

              return {
                kind: 'error',
                reason: refresh.kind === '5xx' ? 'api-unavailable: 5xx' : 'network-error',
              };
            }

            if (recheck.status >= 500) {
              return { kind: 'error', reason: 'api-unavailable: 5xx' };
            }

            if (!recheck.ok) {
              return { kind: 'error', reason: 'network-error' };
            }

            return { kind: 'unauthenticated', reason: 'unexpected' };
          });
        } catch (lockError) {
          return { kind: 'coordination-error', reason: String(lockError) };
        }
      }
      return { kind: 'coordination-error', reason: 'locks-unavailable' };
    }

    if (response.status >= 500) {
      return { kind: 'error', reason: 'api-unavailable: 5xx' };
    }
    if (response.status === 0) {
      return { kind: 'error', reason: 'network-error' };
    }
    return { kind: 'unauthenticated', reason: 'non-401-4xx' };
  } catch {
    return { kind: 'error', reason: 'network-error' };
  }
}

async function login(email: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch(`${getApiBase()}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const data = (await res.json()) as AuthResponse;
      return { kind: 'success', user: data.user };
    }
    if (res.status === 401) {
      return { kind: 'unauthenticated', reason: 'not-authenticated' };
    }
    if (res.status >= 400 && res.status < 500) {
      return { kind: 'error', reason: 'unexpected-response' };
    }
    if (res.status >= 500) {
      return { kind: 'error', reason: 'api-unavailable: 5xx' };
    }
    return { kind: 'error', reason: 'network-error' };
  } catch {
    return { kind: 'error', reason: 'network-error' };
  }
}

async function register(email: string, password: string): Promise<AuthResult> {
  try {
    const res = await fetch(`${getApiBase()}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (res.ok) {
      const data = (await res.json()) as AuthResponse;
      return { kind: 'success', user: data.user };
    }

    if (res.status === 409) {
      return { kind: 'unauthenticated', reason: 'not authenticated' };
    }

    if (res.status >= 400 && res.status < 500) {
      return { kind: 'error', reason: 'unexpected-response' };
    }

    if (res.status >= 500) {
      return { kind: 'error', reason: 'api-unavailable: 5xx' };
    }

    return { kind: 'error', reason: 'network-error' };
  } catch {
    return { kind: 'error', reason: 'network-error' };
  }
}

export { refreshRotation, apiMe, login, register };
