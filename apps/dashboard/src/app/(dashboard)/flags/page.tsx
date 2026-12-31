'use client';

import { useMemo, useState } from 'react';
import { Flag, Plus } from 'lucide-react';
import { useQueries } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useProjects, dashboardKeys, useRestoreFlag } from '@/hooks/useDashboard';
import { getEnvironments, getFlags } from '@/lib/dashboardApi';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { FlagSearch } from '@/components/ui/flag/flagSearch';
import { GlobalFlagList } from '@/components/ui/flag/globalFlagList';
import { PAGE_SIZE, Pagination } from '@/components/ui/pagination';
import type { ProjectResponse } from '@/types/project';
import { Can } from '@/components/ui/auth/can';
import Link from 'next/link';
import { GlobalFlagItem } from '@/types/flag';

const EMPTY_PROJECTS: ProjectResponse[] = [];

export default function FlagsPage() {
  const { state } = useAuth();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showArchived, setShowArchived] = useState(false);

  const memberships = useMemo(
    () => (state.kind === 'authenticated' ? state.memberships : []),
    [state],
  );

  const organizationIds = memberships.map((membership) => membership.organizationId);

  const projectsQuery = useProjects(organizationIds);
  const restoreFlagMutation = useRestoreFlag();
  const projects = projectsQuery.data ?? EMPTY_PROJECTS;

  const environmentQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: dashboardKeys.environments(project.organizationId, project.id),
      queryFn: () => getEnvironments(project.organizationId, project.id),
      enabled: projectsQuery.isSuccess,
    })),
  });

  const environments = useMemo(
    () =>
      projects.flatMap((project, index) =>
        (environmentQueries[index]?.data ?? [])
          .filter((environment) => !environment.archivedAt)
          .map((environment) => ({
            environment,
            project,
          })),
      ),
    [projects, environmentQueries],
  );

  const flagQueries = useQueries({
    queries: environments.map(({ environment, project }) => ({
      queryKey: [
        ...dashboardKeys.flags(project.organizationId, project.id, environment.id),
        { archived: showArchived },
      ],
      queryFn: () =>
        getFlags(project.organizationId, project.id, environment.id, undefined, showArchived),
      enabled: true,
    })),
  });
  const flagItems = useMemo<GlobalFlagItem[]>(() => {
    const groupedFlags = new Map<string, GlobalFlagItem>();
    environments.forEach(({ environment, project }, index) => {
      const result = flagQueries[index]?.data;
      if (!result) {
        return;
      }
      result.flags.forEach((flag) => {
        let item = groupedFlags.get(flag.id);

        if (!item) {
          item = {
            flag,
            projectName: project.name,
            environments: [],
          };

          groupedFlags.set(flag.id, item);
        }

        const config = result.configs.find((config) => config.flagId === flag.id);

        item.environments.push({
          id: environment.id,
          name: environment.name,
          enabled: config?.enabled ?? null,
        });
      });
    });

    return Array.from(groupedFlags.values());
  }, [environments, flagQueries]);

  const isLoading =
    state.kind === 'loading' ||
    projectsQuery.isPending ||
    environmentQueries.some((query) => query.isPending) ||
    flagQueries.some((query) => query.isPending);

  const hasError =
    state.kind === 'error' ||
    projectsQuery.isError ||
    environmentQueries.some((query) => query.isError) ||
    flagQueries.some((query) => query.isError);

  const filteredFlags = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return flagItems;
    }

    return flagItems.filter(
      ({ flag, projectName, environments }) =>
        flag.name.toLowerCase().includes(normalizedSearch) ||
        flag.key.toLowerCase().includes(normalizedSearch) ||
        projectName.toLowerCase().includes(normalizedSearch) ||
        environments.some((environment) =>
          environment.name.toLowerCase().includes(normalizedSearch),
        ),
    );
  }, [flagItems, search]);

  const totalPages = Math.max(1, Math.ceil(filteredFlags.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const paginatedFlags = filteredFlags.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const handleRestore = (item: GlobalFlagItem) => {
    const environment = item.environments[0];

    if (!environment) {
      return;
    }

    restoreFlagMutation.mutate(
      {
        organizationId: item.flag.organizationId,
        projectId: item.flag.projectId,
        environmentId: environment.id,
        flagKey: item.flag.key,
      },
      {
        onSuccess: () => {
          setShowArchived(false);
          setPage(1);
        },
      },
    );
  };

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (hasError) {
    return (
      <DashboardErrorState
        title="Unable to load feature flags"
        description="We could not load your feature flags. Please try again."
        onRetry={() => {
          if (projectsQuery.isError) {
            void projectsQuery.refetch();
          }

          environmentQueries.forEach((query) => {
            if (query.isError) {
              void query.refetch();
            }
          });

          flagQueries.forEach((query) => {
            if (query.isError) {
              void query.refetch();
            }
          });
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Feature flags"
        description="View feature flags across all your projects and environments."
        actions={
          <Can permission="flag:create">
            <Link
              href="/create-flag"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Create flag
            </Link>
          </Can>
        }
      />
      <div className="relative flex items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => {
            setShowArchived(false);
            setPage(1);
          }}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Active
        </button>

        <button
          type="button"
          onClick={() => {
            setShowArchived(true);
            setPage(1);
          }}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Archived
        </button>

        <span
          className={`absolute bottom-0 h-0.5 bg-black transition-all duration-300 ease-in-out ${
            showArchived ? 'left-20 w-23' : 'left-0 w-20'
          }`}
        />
      </div>
      {flagItems.length === 0 ? (
        <DashboardEmptyState
          title={showArchived ? 'No archived feature flags' : 'No feature flags yet'}
          description={
            showArchived
              ? 'Archived feature flags will appear here.'
              : 'Create your first feature flag to get started.'
          }
        />
      ) : (
        <section className="space-y-4">
          <FlagSearch
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />

          {filteredFlags.length === 0 ? (
            <DashboardEmptyState
              icon={<Flag className="size-5" />}
              title="No matching feature flags"
              description="Try adjusting your search to find what you're looking for."
            />
          ) : (
            <div className="space-y-4">
              <GlobalFlagList
                items={paginatedFlags}
                showRestore={showArchived}
                restoringFlagKey={
                  restoreFlagMutation.isPending
                    ? (restoreFlagMutation.variables?.flagKey ?? null)
                    : null
                }
                restoreErrorFlagKey={
                  restoreFlagMutation.isError
                    ? (restoreFlagMutation.variables?.flagKey ?? null)
                    : null
                }
                restoreError={restoreFlagMutation.error}
                onRestoreDialogOpen={() => restoreFlagMutation.reset()}
                onRestore={handleRestore}
              />

              <Pagination
                page={currentPage}
                totalItems={filteredFlags.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
