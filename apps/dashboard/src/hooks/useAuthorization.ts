'use client';

import { useAuth } from '@/contexts/AuthContext';
import { hasPermission, type PermissionKey } from '@squidflag/contracts';

export function useAuthorization(organizationId: string) {
  const { state } = useAuth();

  const membership =
    state.kind === 'authenticated'
      ? state.memberships.find((item) => item.organizationId === organizationId)
      : undefined;

  const can = (permission: PermissionKey) =>
    membership ? hasPermission(membership.role, permission) : false;

  return {
    role: membership?.role,
    can,
  };
}
