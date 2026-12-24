'use client';

import { FolderKanban, Flag, Globe, RefreshCw } from 'lucide-react';

import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardStatCard } from '@/components/ui/dashboard/dashboardStatCard';
import { DashboardSection } from '@/components/ui/dashboard/dashboardSection';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { useDashboardOverview } from '@/hooks/use-dashboard-overview';
import { DashboardStatGrid } from '@/components/ui/dashboard/dashboardStatGrid';
import Link from 'next/link';

export default function Home() {
  const { projects, stats, isLoading, isError, refetch } = useDashboardOverview();

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (isError) {
    return (
      <DashboardErrorState
        title="Unable to load dashboard"
        description="Something went wrong while fetching your workspace data."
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
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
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
              <Link
                href="/create-project"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Create project
              </Link>
            }
            description="Create your first project to start managing feature flags."
          />
        ) : (
          <div className="divide-y divide-border">
            {projects.map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <FolderKanban className="size-4 text-muted-foreground" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{project.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{project.slug}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardSection>
    </div>
  );
}
