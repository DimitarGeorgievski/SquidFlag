'use client';

import type { ReactNode } from 'react';
import { hasPermission, type PermissionKey } from '@squidflag/contracts';
import { useAuth } from '@/contexts/AuthContext';
import { useAuthorization } from '@/hooks/useAuthorization';

type CanProps = {
  organizationId?: string;
  permission: PermissionKey;
  children: ReactNode;
  fallback?: ReactNode;
};

export function Can({ organizationId, permission, children, fallback = null }: CanProps) {
  const { state } = useAuth();
  const authorization = useAuthorization(organizationId ?? '');

  const allowed = organizationId
    ? authorization.can(permission)
    : state.kind === 'authenticated' &&
      state.memberships.some((membership) => hasPermission(membership.role, permission));

  return allowed ? children : fallback;
}
