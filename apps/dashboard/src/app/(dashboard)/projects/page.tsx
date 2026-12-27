'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus } from 'lucide-react';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardSection } from '@/components/ui/dashboard/dashboardSection';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { Pagination } from '@/components/ui/pagination';
import { useDashboardOverview } from '@/hooks/useDashboardOverview';
import { ProjectList } from '@/components/ui/project/projectList';
import { ArchivedProjectCard } from '@/components/ui/project/archivedProjectCard';
import { Can } from '@/components/ui/auth/can';
import { getArchivedProjects, restoreProject } from '@/lib/dashboardApi';

type ProjectTab = 'active' | 'archived';

const PAGE_SIZE = 10;

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const { projects, isLoading, isError, refetch } = useDashboardOverview();

  const [tab, setTab] = useState<ProjectTab>('active');
  const [page, setPage] = useState(1);

  const archivedQuery = useQuery({
    queryKey: ['projects', 'archived'],
    queryFn: getArchivedProjects,
  });

  const restoreMutation = useMutation({
    mutationFn: ({ organizationId, projectId }: { organizationId: string; projectId: string }) =>
      restoreProject(organizationId, projectId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects', 'archived'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const archivedProjects = archivedQuery.data ?? [];
  const currentCount = tab === 'active' ? projects.length : archivedProjects.length;
  const totalPages = Math.max(1, Math.ceil(currentCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedProjects = projects.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const paginatedArchivedProjects = archivedProjects.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const handleTabChange = (nextTab: ProjectTab) => {
    setTab(nextTab);
    setPage(1);
    restoreMutation.reset();
  };

  const handleRestore = (organizationId: string, projectId: string) => {
    restoreMutation.mutate({ organizationId, projectId });
  };

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (isError) {
    return (
      <DashboardErrorState
        title="Unable to load projects"
        description="Something went wrong while getting your projects."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Projects"
        description="Manage your projects across organizations."
        actions={
          <Can permission="project:create">
            <Link
              href="/create-project"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Create project
            </Link>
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
          <span className="ml-2 text-xs text-muted-foreground">{projects.length}</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('archived')}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Archived
          {archivedQuery.data && (
            <span className="ml-2 text-xs text-muted-foreground">{archivedProjects.length}</span>
          )}
        </button>

        <span
          className={`absolute bottom-0 h-0.5 bg-black transition-all duration-300 ease-in-out ${
            tab === 'active' ? 'left-0 w-22' : 'left-23 w-25'
          }`}
        />
      </div>

      {tab === 'active' ? (
        <DashboardSection
          title="Active projects"
          description={`${projects.length} ${projects.length === 1 ? 'project' : 'projects'} across your organizations.`}
        >
          {projects.length === 0 ? (
            <DashboardEmptyState
              icon={<FolderKanban className="size-5" />}
              title="No projects yet"
              description="Create your first project to start managing feature flags."
            />
          ) : (
            <div className="space-y-4">
              <ProjectList projects={paginatedProjects} />
              <Pagination page={currentPage} totalItems={projects.length} onPageChange={setPage} />
            </div>
          )}
        </DashboardSection>
      ) : (
        <DashboardSection
          title="Archived projects"
          description={`${archivedProjects.length} archived ${archivedProjects.length === 1 ? 'project' : 'projects'}.`}
        >
          {archivedQuery.isLoading ? (
            <DashboardLoadingState />
          ) : archivedQuery.isError ? (
            <DashboardErrorState
              title="Unable to load archived projects"
              description="Something went wrong while getting your archived projects."
              onRetry={() => archivedQuery.refetch()}
            />
          ) : archivedProjects.length === 0 ? (
            <DashboardEmptyState
              icon={<FolderKanban className="size-5" />}
              title="No archived projects"
              description="Projects you archive will appear here."
            />
          ) : (
            <div className="space-y-4">
              {restoreMutation.isError && (
                <p className="text-sm text-destructive">
                  {restoreMutation.error.message || 'Unable to restore project.'}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedArchivedProjects.map((project) => (
                  <ArchivedProjectCard
                    key={project.id}
                    project={project}
                    isRestoring={
                      restoreMutation.isPending &&
                      restoreMutation.variables?.projectId === project.id
                    }
                    onRestore={handleRestore}
                  />
                ))}
              </div>

              <Pagination
                page={currentPage}
                totalItems={archivedProjects.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </DashboardSection>
      )}
    </div>
  );
}
