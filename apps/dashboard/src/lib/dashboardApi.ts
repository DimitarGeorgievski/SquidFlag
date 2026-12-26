import { ProjectResponse } from '@/types/project';
import { axiosClient } from './axiosClient';
import { EnvironmentResponse } from '@/types/environment';
import { DashboardFlagsResponse } from '@/types/flag';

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
