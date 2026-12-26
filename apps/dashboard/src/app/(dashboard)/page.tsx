'use client';

import { FolderKanban, Flag, Globe, RefreshCw } from 'lucide-react';

import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardStatCard } from '@/components/ui/dashboard/dashboardStatCard';
import { DashboardSection } from '@/components/ui/dashboard/dashboardSection';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { useDashboardOverview } from '@/hooks/useDashboardOverview';
import { DashboardStatGrid } from '@/components/ui/dashboard/dashboardStatGrid';
import { useState } from 'react';
import { Pagination } from '@/components/ui/pagination';
import Link from 'next/link';
import { OverviewProjectCard } from '@/components/ui/project/overviewProjectCard';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/auth/can';

export default function Home() {
  const { projects, stats, isLoading, isError, refetch } = useDashboardOverview();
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
        title="Unable to load dashboard"
        description="Something went wrong while getting your workspace data."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Overview"
        description="Manage and monitor your feature flags across projects."
        actions={
          <Button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors"
          >
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        }
      />

      <DashboardSection title="Workspace overview" description="A summary of your workspace.">
        <DashboardStatGrid>
          <DashboardStatCard
            title="Projects"
            value={stats.projects}
            description="Active projects"
            icon={<FolderKanban className="size-4" />}
          />

          <DashboardStatCard
            title="Environments"
            value={stats.environments}
            description="Active environments"
            icon={<Globe className="size-4" />}
          />

          <DashboardStatCard
            title="Feature flags"
            value={stats.flags}
            description="Configured flags across environments"
            icon={<Flag className="size-4" />}
          />
        </DashboardStatGrid>
      </DashboardSection>

      <DashboardSection title="Projects" description="Projects across your organizations.">
        {projects.length === 0 ? (
          <DashboardEmptyState
            icon={<FolderKanban className="size-5" />}
            title="No projects yet"
            action={
              <Can permission="project:create">
                <Link
                  href="/create-project"
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Create project
                </Link>
              </Can>
            }
            description="Create your first project to start managing feature flags."
          />
        ) : (
          <div className="space-y-4">
            <div className="divide-y divide-border">
              {paginatedProjects.map((project) => (
                <OverviewProjectCard key={project.id} project={project} />
              ))}
            </div>

            <Pagination page={currentPage} totalItems={projects.length} onPageChange={setPage} />
          </div>
        )}
      </DashboardSection>
    </div>
  );
}
