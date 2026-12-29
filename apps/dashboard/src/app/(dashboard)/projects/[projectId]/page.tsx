'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Flag, Plus } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { ProjectFlagsSection } from '@/components/ui/flag/projectFlagsSection';
import { useProjects, useEnvironments, useFlags } from '@/hooks/useDashboard';
import { Can } from '@/components/ui/auth/can';
import { ProjectActions } from '@/components/ui/project/projectActions';

export default function ProjectDetailsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedEnvironmentId = searchParams.get('environmentId') ?? '';
  const projectId = params.projectId;

  const { state } = useAuth();
  const [search, setSearch] = useState('');

  const memberships = state.kind === 'authenticated' ? state.memberships : [];
  const organizationIds = memberships.map((membership) => membership.organizationId);
  const projectsQuery = useProjects(organizationIds);
  const project = projectsQuery.data?.find((item) => item.id === projectId);
  const organizationId = project?.organizationId ?? '';
  const environmentsQuery = useEnvironments(organizationId, projectId);
  const environments =
    environmentsQuery.data?.filter((environment) => !environment.archivedAt) ?? [];
  const selectedEnvironment =
    environments.find((environment) => environment.id === requestedEnvironmentId) ??
    environments[0];
  const flagsQuery = useFlags(organizationId, projectId, selectedEnvironment?.id ?? '');

  if (state.kind === 'loading' || projectsQuery.isLoading) {
    return <DashboardLoadingState />;
  }

  if (state.kind === 'error' || projectsQuery.isError) {
    return (
      <DashboardErrorState
        onRetry={() => {
          void projectsQuery.refetch();
        }}
      />
    );
  }

  if (!project) {
    return (
      <DashboardEmptyState
        icon={<Flag />}
        title="Project not found"
        description="The project could not be found or you do not have access to it."
        action={
          <Link href="/projects" className="text-sm font-medium text-primary hover:underline">
            Back to projects
          </Link>
        }
      />
    );
  }

  if (environmentsQuery.isLoading) {
    return <DashboardLoadingState />;
  }

  if (environmentsQuery.isError) {
    return (
      <DashboardErrorState
        onRetry={() => {
          void environmentsQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/projects"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Projects
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <DashboardPageHeader title={project.name} description={project.slug} />
          <ProjectActions project={project} variant="buttons" />
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">Environments</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select an environment to view its feature flags.
          </p>
        </div>

        {environments.length === 0 ? (
          <DashboardEmptyState
            icon={<Flag />}
            title="No environments yet"
            description="Create an environment to start managing feature flags."
            action={
              <Can organizationId={project.organizationId} permission="environment:create">
                <Link
                  href={`/projects/${project.id}/environments/create`}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-transform hover:bg-primary/90 active:scale-[0.97]"
                >
                  <Plus size={16} />
                  Create environment
                </Link>
              </Can>
            }
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {environments.map((environment) => {
              console.log(environment.name, environment.id);
              const isSelected = environment.id === selectedEnvironment?.id;

              return (
                <button
                  key={environment.id}
                  type="button"
                  onClick={() => {
                    const nextUrl = new URL(window.location.href);
                    nextUrl.searchParams.set('environmentId', environment.id);

                    router.replace(`${nextUrl.pathname}${nextUrl.search}`, {
                      scroll: false,
                    });

                    setSearch('');
                  }}
                  className={`rounded-md cursor-pointer border px-4 py-2 text-sm font-medium transition-colors ${
                    isSelected
                      ? 'border-blue-200 bg-blue-50  dark:border-blue-900 dark:bg-blue-950/60 dark:text-white'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {environment.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedEnvironment && (
        <ProjectFlagsSection
          environmentId={selectedEnvironment.id}
          organizationId={project.organizationId}
          environmentName={selectedEnvironment.name}
          flags={flagsQuery.data?.flags ?? []}
          configs={flagsQuery.data?.configs ?? []}
          search={search}
          onSearchChange={setSearch}
          isLoading={flagsQuery.isLoading}
          isError={flagsQuery.isError}
          createHref={`/projects/${project.id}/flags/create`}
        />
      )}
    </div>
  );
}
