'use client';

import { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import { useQueries } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { useProjects, dashboardKeys } from '@/hooks/useDashboard';
import { getEnvironments } from '@/lib/dashboardApi';

import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';

import { EnvironmentSearch } from '@/components/ui/environment/environmentSearch';
import { EnvironmentList } from '@/components/ui/environment/environmentList';
import { ProjectResponse } from '@/types/project';

export default function EnvironmentsPage() {
  const { state } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const EMPTY_PROJECTS: ProjectResponse[] = [];
  const memberships = useMemo(
    () => (state.kind === 'authenticated' ? state.memberships : []),
    [state],
  );

  const organizationIds = memberships.map((membership) => membership.organizationId);

  const projectsQuery = useProjects(organizationIds);
  const projects = projectsQuery.data ?? EMPTY_PROJECTS;

  const environmentQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: dashboardKeys.environments(project.organizationId, project.id),
      queryFn: () => getEnvironments(project.organizationId, project.id),
      enabled: projectsQuery.isSuccess,
    })),
  });

  const isLoading =
    state.kind === 'loading' ||
    projectsQuery.isLoading ||
    environmentQueries.some((query) => query.isPending);

  const hasError =
    state.kind === 'error' ||
    projectsQuery.isError ||
    environmentQueries.some((query) => query.isError);

  const environments = useMemo(
    () =>
      projects.flatMap((project, index) => {
        const organization = memberships.find(
          (membership) => membership.organizationId === project.organizationId,
        );

        return (environmentQueries[index]?.data ?? [])
          .filter((environment) => !environment.archivedAt)
          .map((environment) => ({
            environment,
            projectName: project.name,
            organizationName: organization?.organizationName ?? 'Organization',
          }));
      }),
    [projects, memberships, environmentQueries],
  );

  const filteredEnvironments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return environments;
    }

    return environments.filter(
      ({ environment, projectName, organizationName }) =>
        environment.name.toLowerCase().includes(normalizedSearch) ||
        environment.key.toLowerCase().includes(normalizedSearch) ||
        projectName.toLowerCase().includes(normalizedSearch) ||
        organizationName.toLowerCase().includes(normalizedSearch),
    );
  }, [environments, search]);

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (hasError) {
    return (
      <DashboardErrorState
        description="We could not load your environment data. Please try again."
        onRetry={() => {
          if (projectsQuery.isError) {
            void projectsQuery.refetch();
          }

          environmentQueries.forEach((query) => {
            if (query.isError) {
              void query.refetch();
            }
          });
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        title="Environments"
        description="Manage environments across all your projects."
      />

      {environments.length === 0 ? (
        <DashboardEmptyState
          icon={<Layers />}
          title="No environments yet"
          description="Your environments from all projects will appear here once you create them."
        />
      ) : (
        <section className="space-y-4">
          <EnvironmentSearch
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />

          {filteredEnvironments.length === 0 ? (
            <DashboardEmptyState
              icon={<Layers />}
              title="No matching environments"
              description="Try adjusting your search to find what you're looking for."
            />
          ) : (
            <EnvironmentList
              environments={filteredEnvironments}
              page={page}
              onPageChange={setPage}
            />
          )}
        </section>
      )}
    </div>
  );
}
