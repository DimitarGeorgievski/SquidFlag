'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProjects, dashboardKeys } from '@/hooks/useDashboard';
import { getEnvironments, getArchivedEnvironments, restoreEnvironment } from '@/lib/dashboardApi';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { PAGE_SIZE, Pagination } from '@/components/ui/pagination';
import { EnvironmentSearch } from '@/components/ui/environment/environmentSearch';
import { EnvironmentList } from '@/components/ui/environment/environmentList';
import { ArchivedEnvironmentCard } from '@/components/ui/environment/archivedEnvironmentCard';

import { ProjectResponse } from '@/types/project';
import { useRouter } from 'next/navigation';
import { Can } from '@/components/ui/auth/can';

type EnvironmentTab = 'active' | 'archived';

export default function EnvironmentsPage() {
  const queryClient = useQueryClient();
  const { state } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<EnvironmentTab>('active');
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

  const archivedQuery = useQuery({
    queryKey: ['environments', 'archived'],
    queryFn: getArchivedEnvironments,
  });

  const environmentQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: dashboardKeys.environments(project.organizationId, project.id),
      queryFn: () => getEnvironments(project.organizationId, project.id),
      enabled: projectsQuery.isSuccess,
    })),
  });

  const restoreMutation = useMutation({
    mutationFn: ({
      organizationId,
      projectId,
      environmentId,
    }: {
      organizationId: string;
      projectId: string;
      environmentId: string;
    }) => restoreEnvironment(organizationId, projectId, environmentId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['environments', 'archived'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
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

  const archivedEnvironments = archivedQuery.data ?? [];

  const currentCount = tab === 'active' ? filteredEnvironments.length : archivedEnvironments.length;

  const totalPages = Math.max(1, Math.ceil(currentCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const handleTabChange = (nextTab: EnvironmentTab) => {
    setTab(nextTab);
    setPage(1);
    restoreMutation.reset();
  };

  const handleRestore = (organizationId: string, projectId: string, environmentId: string) => {
    restoreMutation.mutate({ organizationId, projectId, environmentId });
  };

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
        actions={
          <Can permission="environment:create">
            <button
              type="button"
              onClick={() => router.push('/environments/create')}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus size={16} />
              Create environment
            </button>
          </Can>
        }
      />

      <div className="relative flex items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => handleTabChange('active')}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Active
          <span className="ml-2 text-xs text-muted-foreground">{filteredEnvironments.length}</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('archived')}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Archived
          {archivedQuery.data && (
            <span className="ml-2 text-xs text-muted-foreground">
              {archivedEnvironments.length}
            </span>
          )}
        </button>

        <span
          className={`absolute bottom-0 h-0.5 bg-black transition-all duration-300 ease-in-out ${
            tab === 'active' ? 'left-0 w-22' : 'left-23 w-25'
          }`}
        />
      </div>

      {tab === 'active' ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Active environments</h2>
            <p className="text-sm text-muted-foreground">
              {filteredEnvironments.length}{' '}
              {filteredEnvironments.length === 1 ? 'environment' : 'environments'} across your
              projects.
            </p>
          </div>

          {environments.length === 0 ? (
            <DashboardEmptyState
              icon={<Layers />}
              title="No environments yet"
              description="Your environments from all projects will appear here once you create them."
            />
          ) : (
            <>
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
                  page={currentPage}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Archived environments</h2>
            <p className="text-sm text-muted-foreground">
              {archivedEnvironments.length}{' '}
              {archivedEnvironments.length === 1 ? 'archived environment' : 'archived environments'}
              .
            </p>
          </div>

          {archivedQuery.isLoading ? (
            <DashboardLoadingState />
          ) : archivedQuery.isError ? (
            <DashboardErrorState
              title="Unable to load archived environments"
              description="Something went wrong while getting your archived environments."
              onRetry={() => archivedQuery.refetch()}
            />
          ) : archivedEnvironments.length === 0 ? (
            <DashboardEmptyState
              icon={<Layers />}
              title="No archived environments"
              description="Environments you archive will appear here."
            />
          ) : (
            <div className="space-y-4">
              {restoreMutation.isError && (
                <p className="text-sm text-destructive">
                  {restoreMutation.error.message || 'Unable to restore environment.'}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {archivedEnvironments
                  .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                  .map((environment) => (
                    <ArchivedEnvironmentCard
                      key={environment.id}
                      environment={environment}
                      isRestoring={
                        restoreMutation.isPending &&
                        restoreMutation.variables?.environmentId === environment.id
                      }
                      onRestore={handleRestore}
                    />
                  ))}
              </div>

              <Pagination
                page={currentPage}
                totalItems={archivedEnvironments.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
