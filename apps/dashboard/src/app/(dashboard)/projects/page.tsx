'use client';

import Link from 'next/link';
import { FolderKanban, Plus } from 'lucide-react';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardSection } from '@/components/ui/dashboard/dashboardSection';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { useDashboardOverview } from '@/hooks/use-dashboard-overview';
import { ProjectList } from '@/components/ui/project/projectList';

export default function ProjectsPage() {
  const { projects, isLoading, isError, refetch } = useDashboardOverview();

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (isError) {
    return (
      <DashboardErrorState
        title="Unable to load projects"
        description="Something went wrong while fetching your projects."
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
          <Link
            href="/create-project"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Create project
          </Link>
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
          <ProjectList projects={projects} />
        )}
      </DashboardSection>
    </div>
  );
}
