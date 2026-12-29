'use client';

import { useQuery } from '@tanstack/react-query';
import { getProjects, getEnvironments, getFlags, getFlag } from '@/lib/dashboardApi';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  projects: (organizationId: string) => [...dashboardKeys.all, 'projects', organizationId] as const,
  environments: (organizationId: string, projectId: string) =>
    [...dashboardKeys.all, 'environments', organizationId, projectId] as const,
  flags: (organizationId: string, projectId: string, environmentId: string) =>
    [...dashboardKeys.all, 'flags', organizationId, projectId, environmentId] as const,
  flagDetail: (organizationId: string, projectId: string, environmentId: string, flagKey: string) =>
    [
      ...dashboardKeys.all,
      'flag-detail',
      organizationId,
      projectId,
      environmentId,
      flagKey,
    ] as const,
};

export function useProjects(organizationIds: string[]) {
  return useQuery({
    queryKey: [...dashboardKeys.all, 'projects', organizationIds],
    queryFn: async () => {
      const projects = await Promise.all(
        organizationIds.map((organizationId) => getProjects(organizationId)),
      );

      return projects.flat();
    },
    enabled: organizationIds.length > 0,
  });
}

export function useEnvironments(organizationId: string, projectId: string) {
  return useQuery({
    queryKey: dashboardKeys.environments(organizationId, projectId),
    queryFn: () => getEnvironments(organizationId, projectId),
    enabled: Boolean(organizationId && projectId),
  });
}

export function useFlags(organizationId: string, projectId: string, environmentId: string) {
  return useQuery({
    queryKey: dashboardKeys.flags(organizationId, projectId, environmentId),
    queryFn: () => getFlags(organizationId, projectId, environmentId),
    enabled: Boolean(organizationId && projectId && environmentId),
  });
}

export function useFlagDetail(
  organizationId: string,
  projectId: string,
  environmentId: string,
  flagKey: string,
) {
  return useQuery({
    queryKey: dashboardKeys.flagDetail(organizationId, projectId, environmentId, flagKey),
    queryFn: () => getFlag(organizationId, projectId, environmentId, flagKey),
    enabled: Boolean(organizationId && projectId && environmentId && flagKey),
  });
}
