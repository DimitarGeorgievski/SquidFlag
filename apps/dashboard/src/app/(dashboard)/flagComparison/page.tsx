'use client';

import { useMemo, useState } from 'react';
import { GitCompareArrows } from 'lucide-react';
import { useProjects } from '@/hooks/useDashboard';
import { useFlagComparison } from '@/hooks/useFlagComparison';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { useAuth } from '@/contexts/AuthContext';

function BooleanValue({ value }: { value: boolean }) {
  return (
    <span className={value ? 'font-medium text-emerald-600' : 'font-medium text-muted-foreground'}>
      {String(value)}
    </span>
  );
}

export default function FlagComparisonPage() {
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const { state } = useAuth();

  const memberships = useMemo(
    () => (state.kind === 'authenticated' ? state.memberships : []),
    [state],
  );

  const organizationIds = memberships.map((membership) => membership.organizationId);

  const projectsQuery = useProjects(organizationIds);
  const projects = projectsQuery.data ?? [];
  const selectedProject = projects.find((project) => project.id === selectedProjectId);
  const comparisonQuery = useFlagComparison(selectedProject?.organizationId, selectedProjectId);
  const comparison = comparisonQuery.data;
  if (projectsQuery.isLoading) {
    return <DashboardLoadingState />;
  }

  if (projectsQuery.isError) {
    return (
      <DashboardErrorState
        title="Unable to load projects"
        description="We could not load your projects."
        onRetry={() => void projectsQuery.refetch()}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Flag comparison"
        description="Compare feature flag configurations across project environments."
      />

      <div className="max-w-sm space-y-2">
        <label htmlFor="comparison-project" className="text-sm font-medium">
          Project
        </label>

        <select
          id="comparison-project"
          value={selectedProjectId}
          onChange={(event) => setSelectedProjectId(event.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select a project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {!selectedProjectId ? (
        <DashboardEmptyState
          icon={<GitCompareArrows className="size-5" />}
          title="Select a project"
          description="Choose a project to compare its feature flag configurations."
        />
      ) : comparisonQuery.isLoading ? (
        <DashboardLoadingState />
      ) : comparisonQuery.isError ? (
        <DashboardErrorState
          title="Unable to compare configurations"
          description="We could not load the flag comparison."
          onRetry={() => void comparisonQuery.refetch()}
        />
      ) : !comparison?.results.length ? (
        <DashboardEmptyState
          icon={<GitCompareArrows className="size-5" />}
          title="No feature flags found"
          description="This project does not have any active feature flags to compare."
        />
      ) : (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Configuration overview</h2>
            <p className="text-sm text-muted-foreground">
              {comparison.results.length} feature flags across project environments.
            </p>
          </div>

          <div className="space-y-4">
            {comparison.results.map((flag) => (
              <div
                key={flag.flagKey}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                  <div>
                    <h3 className="font-medium">{flag.flagName}</h3>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{flag.flagKey}</p>
                  </div>

                  <span
                    className={
                      flag.comparisonStatus === 'different'
                        ? 'text-xs font-medium text-amber-600'
                        : flag.comparisonStatus === 'match'
                          ? 'text-xs font-medium text-emerald-600'
                          : 'text-xs font-medium text-muted-foreground'
                    }
                  >
                    {flag.comparisonStatus === 'different'
                      ? 'Configuration differs'
                      : flag.comparisonStatus === 'match'
                        ? 'Configurations match'
                        : flag.comparisonStatus === 'single-configuration'
                          ? 'Only one configuration'
                          : 'Not configured'}
                  </span>
                </div>

                <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
                  {flag.environments.map((environment) => (
                    <div
                      key={environment.environmentId}
                      className="rounded-md border border-border p-4"
                    >
                      <h4 className="font-medium">{environment.environmentName}</h4>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {environment.environmentKey}
                      </p>

                      {environment.configured ? (
                        <div className="mt-4 space-y-2 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="text-muted-foreground">Enabled</span>
                            <BooleanValue value={environment.enabled} />
                          </div>

                          <div className="flex justify-between gap-3">
                            <span className="text-muted-foreground">Default value</span>
                            <BooleanValue value={environment.defaultValue} />
                          </div>
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-muted-foreground">Not configured</p>
                      )}
                    </div>
                  ))}
                </div>

                {flag.differences && (
                  <div className="space-y-2 border-t border-border bg-muted/30 px-5 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      Detected differences
                    </p>

                    {flag.differences.enabled && (
                      <p className="text-sm">
                        <span className="font-medium">Enabled:</span>{' '}
                        {flag.differences.enabled.note}
                      </p>
                    )}

                    {flag.differences.defaultValue && (
                      <p className="text-sm">
                        <span className="font-medium">Default value:</span>{' '}
                        {flag.differences.defaultValue.note}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
