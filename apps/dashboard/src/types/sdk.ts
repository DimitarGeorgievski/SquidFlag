export type SdkKeyScope = 'organization' | 'project' | 'environment';

export type SdkKeyResponse = {
  id: string;
  keyId: string;
  scope: SdkKeyScope;
  organizationId: string;
  projectId?: string;
  environmentId?: string;
  version: number;
  isActive: boolean;
  expiresAt: string | null;
};

export type CreateSdkKeyResponse = {
  keyId: string;
  secret: string;
  version: number;
};

export type RotateSdkKeyResponse = {
  newKeyId: string;
  newSecret: string;
  newVersion: number;
};
