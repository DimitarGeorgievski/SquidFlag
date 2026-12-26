'use client';

import { useQuery } from '@tanstack/react-query';
import { getProjects, getEnvironments, getFlags } from '@/lib/dashboardApi';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  projects: (organizationId: string) => [...dashboardKeys.all, 'projects', organizationId] as const,
  environments: (organizationId: string, projectId: string) =>
    [...dashboardKeys.all, 'environments', organizationId, projectId] as const,
  flags: (organizationId: string, projectId: string, environmentId: string) =>
    [...dashboardKeys.all, 'flags', organizationId, projectId, environmentId] as const,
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
