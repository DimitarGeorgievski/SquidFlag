import { ArchivedProject, ProjectResponse } from '@/types/project';
import { axiosClient } from './axiosClient';
import { ArchivedEnvironment, EnvironmentResponse } from '@/types/environment';
import {
  DashboardFlagsResponse,
  FeatureFlagResponse,
  FlagDetailResponse,
  FlagEnvironmentConfigResponse,
  UpdateFlagPayload,
} from '@/types/flag';

export type OrganizationCreationResponse = {
  organization: {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
  };
  membership: {
    id: string;
    role: string;
    createdAt: string;
  };
};
export type ArchivedOrganization = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  archivedAt: string;
  memberships: {
    role: string;
  }[];
};
const getApiBase = (): string => {
  const apiUrl = window.__SQUIDFLAG_CONFIG__?.apiUrl;

  if (!apiUrl) {
    throw new Error('Dashboard runtime API_URL is not configured');
  }

  return apiUrl;
};

export async function getProjects(organizationId: string): Promise<ProjectResponse[]> {
  const response = await axiosClient.get<ProjectResponse[]>(
    `${getApiBase()}/organizations/${organizationId}/projects`,
  );

  return response.data;
}

export async function getEnvironments(
  organizationId: string,
  projectId: string,
): Promise<EnvironmentResponse[]> {
  const response = await axiosClient.get<EnvironmentResponse[]>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/environments`,
  );

  return response.data;
}

export async function getFlags(
  organizationId: string,
  projectId: string,
  environmentId: string,
): Promise<DashboardFlagsResponse> {
  const response = await axiosClient.get<DashboardFlagsResponse>(`${getApiBase()}/flags`, {
    params: {
      orgId: organizationId,
      projId: projectId,
      envId: environmentId,
    },
  });

  return response.data;
}
export async function createProject(
  organizationId: string,
  dto: { name: string; slug: string },
): Promise<ProjectResponse> {
  const response = await axiosClient.post<ProjectResponse>(
    `${getApiBase()}/organizations/${organizationId}/projects`,
    dto,
  );

  return response.data;
}
export async function getArchivedProjects(): Promise<ArchivedProject[]> {
  const response = await axiosClient.get<ArchivedProject[]>(`${getApiBase()}/projects/archived`);

  return response.data;
}

export async function restoreProject(
  organizationId: string,
  projectId: string,
): Promise<{ success: boolean }> {
  const response = await axiosClient.patch<{ success: boolean }>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/restore`,
  );

  return response.data;
}
export async function renameProject(
  organizationId: string,
  projectId: string,
  dto: { name: string; slug: string },
): Promise<ProjectResponse> {
  const response = await axiosClient.patch<ProjectResponse>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/rename`,
    dto,
  );

  return response.data;
}

export async function archiveProject(
  organizationId: string,
  projectId: string,
): Promise<{ success: boolean }> {
  const response = await axiosClient.patch<{ success: boolean }>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/archive`,
  );

  return response.data;
}

export async function createOrganization(dto: {
  name: string;
  slug: string;
}): Promise<OrganizationCreationResponse> {
  const response = await axiosClient.post<OrganizationCreationResponse>(
    `${getApiBase()}/organizations`,
    dto,
  );

  return response.data;
}

export async function createEnvironment(
  organizationId: string,
  projectId: string,
  dto: { name: string; key: string },
): Promise<EnvironmentResponse> {
  const response = await axiosClient.post<EnvironmentResponse>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/environments`,
    dto,
  );

  return response.data;
}

export async function createFlag(
  organizationId: string,
  projectId: string,
  environmentId: string,
  dto: {
    name: string;
    key: string;
    description?: string;
    enabled: boolean;
    defaultValue: boolean;
  },
) {
  const response = await axiosClient.post(`${getApiBase()}/flags`, dto, {
    params: {
      orgId: organizationId,
      projId: projectId,
      envId: environmentId,
    },
  });

  return response.data;
}
export async function renameOrganization(
  organizationId: string,
  dto: { name: string; slug: string },
) {
  const response = await axiosClient.patch(
    `${getApiBase()}/organizations/${organizationId}/rename`,
    dto,
  );

  return response.data;
}

export async function archiveOrganization(organizationId: string) {
  const response = await axiosClient.patch<{ success: boolean }>(
    `${getApiBase()}/organizations/${organizationId}/archive`,
  );

  return response.data;
}
export async function getArchivedOrganizations(): Promise<ArchivedOrganization[]> {
  const response = await axiosClient.get<ArchivedOrganization[]>(
    `${getApiBase()}/organizations/archived`,
  );

  return response.data;
}

export async function restoreOrganization(organizationId: string) {
  const response = await axiosClient.patch<{ success: boolean }>(
    `${getApiBase()}/organizations/${organizationId}/restore`,
  );

  return response.data;
}

export async function renameEnvironment(
  organizationId: string,
  projectId: string,
  environmentId: string,
  dto: { name: string },
): Promise<EnvironmentResponse> {
  const response = await axiosClient.patch<EnvironmentResponse>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/environments/${environmentId}`,
    dto,
  );

  return response.data;
}

export async function archiveEnvironment(
  organizationId: string,
  projectId: string,
  environmentId: string,
): Promise<EnvironmentResponse & { success: boolean }> {
  const response = await axiosClient.patch<EnvironmentResponse & { success: boolean }>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/environments/${environmentId}/archive`,
  );

  return response.data;
}
export async function getArchivedEnvironments(): Promise<ArchivedEnvironment[]> {
  const response = await axiosClient.get<ArchivedEnvironment[]>(
    `${getApiBase()}/environments/archived`,
  );

  return response.data;
}

export async function restoreEnvironment(
  organizationId: string,
  projectId: string,
  environmentId: string,
): Promise<EnvironmentResponse> {
  const response = await axiosClient.patch<EnvironmentResponse>(
    `${getApiBase()}/organizations/${organizationId}/projects/${projectId}/environments/${environmentId}/restore`,
  );

  return response.data;
}

export async function getFlag(
  organizationId: string,
  projectId: string,
  environmentId: string,
  flagKey: string,
): Promise<FlagDetailResponse> {
  const response = await axiosClient.get<FlagDetailResponse>(
    `${getApiBase()}/flags/${encodeURIComponent(flagKey)}`,
    {
      params: {
        orgId: organizationId,
        projId: projectId,
        envId: environmentId,
      },
    },
  );

  return response.data;
}

export async function updateFlag(
  organizationId: string,
  projectId: string,
  environmentId: string,
  flagKey: string,
  dto: UpdateFlagPayload,
): Promise<{
  flag: FeatureFlagResponse;
  config: FlagEnvironmentConfigResponse;
  envRevision: number;
}> {
  const response = await axiosClient.patch(
    `${getApiBase()}/flags/${encodeURIComponent(flagKey)}`,
    dto,
    {
      params: {
        orgId: organizationId,
        projId: projectId,
        envId: environmentId,
      },
    },
  );

  return response.data;
}
