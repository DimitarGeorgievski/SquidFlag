'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FolderKanban, Plus } from 'lucide-react';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardSection } from '@/components/ui/dashboard/dashboardSection';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { Pagination } from '@/components/ui/pagination';
import { useDashboardOverview } from '@/hooks/useDashboardOverview';
import { ProjectList } from '@/components/ui/project/projectList';
import { Can } from '@/components/ui/auth/can';

export default function ProjectsPage() {
  const { projects, isLoading, isError, refetch } = useDashboardOverview();

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(projects.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedProjects = projects.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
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

      <DashboardSection
        title="All projects"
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
    </div>
  );
}
