export type FeatureFlagResponse = {
  id: string;
  organizationId: string;
  projectId: string;
  key: string;
  name: string;
  description: string | null;
  flagType: 'BOOLEAN';
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

export type FlagEnvironmentConfigResponse = {
  id: string;
  organizationId: string;
  projectId: string;
  environmentId: string;
  flagId: string;
  enabled: boolean;
  defaultValue: boolean;
};

export type DashboardFlagsResponse = {
  flags: FeatureFlagResponse[];
  configs: FlagEnvironmentConfigResponse[];
};

export type GlobalFlagItem = {
  flag: FeatureFlagResponse;
  projectName: string;
  environments: {
    id: string;
    name: string;
    enabled: boolean | null;
  }[];
};
export type FlagDetailResponse = {
  flag: FeatureFlagResponse;
  config: FlagEnvironmentConfigResponse | null;
  rules: {
    id: string;
    priority: number;
    conditions: unknown;
    value: boolean;
  }[];
};

export type UpdateFlagPayload = {
  name?: string;
  description?: string | null;
  enabled?: boolean;
  defaultValue?: boolean;
};
