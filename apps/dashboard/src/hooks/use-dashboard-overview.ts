'use client';

import { useQuery } from '@tanstack/react-query';
import { getProjects, getEnvironments, getFlags } from '@/lib/dashboardApi';
import { useAuth } from '@/contexts/AuthContext';

export function useDashboardOverview() {
  const { state } = useAuth();

  const memberships = state.kind === 'authenticated' ? state.memberships : [];

  const query = useQuery({
    queryKey: ['dashboard', 'overview', memberships.map((membership) => membership.organizationId)],
    enabled: state.kind === 'authenticated',
    queryFn: async () => {
      const organizationData = await Promise.all(
        memberships.map(async (membership) => {
          const projects = await getProjects(membership.organizationId);

          return Promise.all(
            projects
              .filter((project) => !project.archivedAt)
              .map(async (project) => {
                const environments = await getEnvironments(membership.organizationId, project.id);

                const activeEnvironments = environments.filter(
                  (environment) => !environment.archivedAt,
                );

                const environmentFlags = await Promise.all(
                  activeEnvironments.map((environment) =>
                    getFlags(membership.organizationId, project.id, environment.id),
                  ),
                );

                return {
                  project,
                  environments: activeEnvironments,
                  flags: environmentFlags.flatMap((result) => result.flags),
                };
              }),
          );
        }),
      );

      const projects = organizationData.flat();
      const environments = projects.flatMap((item) => item.environments);
      const flags = projects.flatMap((item) => item.flags);

      return {
        projects: projects.map((item) => item.project),
        environments,
        flags,
        stats: {
          projects: projects.length,
          environments: environments.length,
          flags: flags.length,
        },
      };
    },
  });

  return {
    ...query,
    projects: query.data?.projects ?? [],
    environments: query.data?.environments ?? [],
    flags: query.data?.flags ?? [],
    stats: query.data?.stats ?? {
      projects: 0,
      environments: 0,
      flags: 0,
    },
  };
}
