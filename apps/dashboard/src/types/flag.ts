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
  rules: FlagRuleResponse[];
};

export type UpdateFlagPayload = {
  name?: string;
  description?: string | null;
  enabled?: boolean;
  defaultValue?: boolean;
};
import type { Condition } from '@squidflag/contracts';

export type FlagRuleResponse = {
  id: string;
  priority: number;
  conditions: Condition[];
  value: boolean;
};

export type CreateRulePayload = {
  priority: number;
  conditions: Condition[];
  value: boolean;
};

export type UpdateRulePayload = Partial<CreateRulePayload>;

export type DeploymentSnapshot = {
  id: string;
  version: number;
  draftRevision: number;
  activatedAt: string | null;
};

export type DeploymentStatusResponse = {
  draftRevision: number;
  publishedSnapshot: DeploymentSnapshot | null;
  hasChanges: boolean;
};

export type DeploymentHistoryItem = {
  id: string;
  version: number;
  status: 'ACTIVE' | 'SUPERSEDED';
  draftRevision: number;
  sourceVersion: number | null;
  comment: string | null;
  createdAt: string;
  activatedAt: string | null;
};

export type DeploymentPublishResponse = {
  success: boolean;
  publishedSnapshot: {
    id: string;
    version: number;
    status: 'ACTIVE' | 'FAILED';
    storageKey: string;
  };
  draftRevision: number;
};

export type DeploymentActionResponse = {
  success: boolean;
};

export type EnvironmentComparisonBase = {
  environmentId: string;
  environmentKey: string;
  environmentName: string;
};

export type ConfiguredEnvironmentComparison = EnvironmentComparisonBase & {
  configured: true;
  enabled: boolean;
  defaultValue: boolean;
};

export type UnconfiguredEnvironmentComparison = EnvironmentComparisonBase & {
  configured: false;
};

export type EnvironmentConfigurationComparison =
  ConfiguredEnvironmentComparison | UnconfiguredEnvironmentComparison;

export type ConfigurationDifference = {
  values: Record<string, boolean>;
  note: string;
};

export type FlagConfigurationDifferences = {
  enabled?: ConfigurationDifference;
  defaultValue?: ConfigurationDifference;
};

export type FlagConfigurationComparison = {
  flagKey: string;
  flagName: string;
  environments: EnvironmentConfigurationComparison[];
  comparisonStatus: ConfigurationComparisonStatus;
  differences?: FlagConfigurationDifferences;
};

export type ConfigurationComparisonResponse = {
  projectId: string;
  comparisonMode: 'across-environments';
  results: FlagConfigurationComparison[];
};
export type ConfigurationComparisonStatus =
  'match' | 'different' | 'single-configuration' | 'not-configured';

export type RestoreFlagParams = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  flagKey: string;
};
