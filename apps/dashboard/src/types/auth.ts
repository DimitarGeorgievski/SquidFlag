export type AuthUser = {
  id: string;
  email: string;
};

export type OrganizationMembership = {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';
};

export type AuthMeResponse = {
  user: AuthUser;
  memberships: OrganizationMembership[];
};

export type AuthResponse = {
  user: AuthUser;
};

export type RefreshOutcome =
  | { kind: 'success' }
  | { kind: 'unauthenticated'; reason: string }
  | { kind: 'network-error' }
  | { kind: '5xx'; statusCode: number };

export type AuthResult =
  | {
      kind: 'success';
      user: AuthUser;
      memberships: OrganizationMembership[];
    }
  | { kind: 'unauthenticated'; reason: string }
  | { kind: 'error'; reason: string }
  | { kind: 'coordination-error'; reason: string };
