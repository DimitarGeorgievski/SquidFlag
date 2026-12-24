'use client';

import { createContext, useContext, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiMe, login, register, logout as apiLogout } from '../lib/api';
import type { AuthResult, AuthUser, OrganizationMembership } from '@/types/auth';

type AuthState =
  | { kind: 'loading' }
  | {
      kind: 'authenticated';
      user: AuthUser;
      memberships: OrganizationMembership[];
    }
  | { kind: 'unauthenticated'; reason: string }
  | { kind: 'error'; reason: string };

type AuthContextValue = {
  state: AuthState;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AUTH_QUERY_KEY = ['auth', 'me'] as const;

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return ctx;
};

const getAuthError = (result: AuthResult): Error => {
  switch (result.kind) {
    case 'unauthenticated':
      return new Error(result.reason);
    case 'error':
      return new Error(result.reason);
    case 'coordination-error':
      return new Error(`coordination-error: ${result.reason}`);
    case 'success':
      return new Error('Unexpected authentication state');
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();

  const { data, isPending, isError, error } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const result = await apiMe();

      if (result.kind === 'success') {
        return {
          user: result.user,
          memberships: result.memberships,
        };
      }

      if (result.kind === 'unauthenticated') {
        return null;
      }

      throw getAuthError(result);
    },
  });

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      const result = await login(email, password);

      if (result.kind !== 'success') {
        throw getAuthError(result);
      }

      queryClient.setQueryData(AUTH_QUERY_KEY, {
        user: result.user,
        memberships: [],
      });
    },
    [queryClient],
  );

  const handleRegister = useCallback(
    async (email: string, password: string) => {
      const result = await register(email, password);

      if (result.kind !== 'success') {
        throw getAuthError(result);
      }

      queryClient.setQueryData(AUTH_QUERY_KEY, {
        user: result.user,
        memberships: [],
      });
    },
    [queryClient],
  );

  const handleLogout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      queryClient.clear();
    }
  }, [queryClient]);

  let state: AuthState;

  if (isPending) {
    state = { kind: 'loading' };
  } else if (isError) {
    state = { kind: 'error', reason: error.message };
  } else if (data) {
    state = {
      kind: 'authenticated',
      user: data.user,
      memberships: data.memberships,
    };
  } else {
    state = {
      kind: 'unauthenticated',
      reason: 'not-authenticated',
    };
  }

  return (
    <AuthContext.Provider
      value={{
        state,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export type { AuthState, AuthContextValue };
