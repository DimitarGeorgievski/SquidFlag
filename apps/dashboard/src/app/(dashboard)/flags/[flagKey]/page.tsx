'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { ArrowLeft, Flag } from 'lucide-react';
import axios from 'axios';

import { useAuth } from '@/contexts/AuthContext';
import { useProjects, useEnvironments, useFlagDetail } from '@/hooks/useDashboard';
import { deleteFlag, updateFlag } from '@/lib/dashboardApi';
import { updateFlagSchema } from '@/features/flag/schema/flag.schema';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { Can } from '@/components/ui/auth/can';
import { RuleManagement } from '@/components/ui/flag/ruleManagment';
import { DeploymentPanel } from '@/components/ui/flag/deploymentPanel';
import { AlertDialog } from 'radix-ui';

type EditFlagFormProps = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  flagKey: string;
  initialValues: {
    name: string;
    description: string;
    enabled: boolean;
    defaultValue: boolean;
  };
};

function EditFlagForm({
  organizationId,
  projectId,
  environmentId,
  flagKey,
  initialValues,
}: EditFlagFormProps) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState('');

  const mutation = useMutation({
    mutationFn: (values: EditFlagFormProps['initialValues']) =>
      updateFlag(organizationId, projectId, environmentId, flagKey, {
        name: values.name,
        description: values.description.trim() || null,
        enabled: values.enabled,
        defaultValue: values.defaultValue,
      }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });
    },

    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;
        setApiError(
          Array.isArray(message)
            ? message.join(', ')
            : (message ?? 'Unable to update feature flag. Please try again.'),
        );
        return;
      }

      setApiError('Something went wrong. Please try again.');
    },
  });

  const form = useForm({
    defaultValues: initialValues,

    onSubmit: async ({ value }) => {
      const result = updateFlagSchema.safeParse(value);

      if (!result.success) {
        return;
      }

      setApiError('');

      try {
        await mutation.mutateAsync(result.data);
      } catch {
        return;
      }
    },
  });

  return (
    <section className="w-full max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6">
      <div>
        <h2 className="text-base font-semibold">Edit feature flag</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the flag details and its configuration for this environment.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-5"
      >
        <form.Field
          name="name"
          validators={{
            onBlur: ({ value }) => {
              const result = updateFlagSchema.shape.name.safeParse(value);
              return result.success ? undefined : result.error.issues[0]?.message;
            },
          }}
        >
          {(field) => (
            <div className="space-y-2">
              <label htmlFor="flag-name" className="text-sm font-medium">
                Flag name
              </label>
              <input
                id="flag-name"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                maxLength={100}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
              {field.state.meta.errors.length > 0 && (
                <p className="text-xs text-destructive">{field.state.meta.errors.join(', ')}</p>
              )}
            </div>
          )}
        </form.Field>

        <div className="space-y-2">
          <label htmlFor="flag-key" className="text-sm font-medium">
            Flag key
          </label>
          <input
            id="flag-key"
            value={flagKey}
            disabled
            className="h-10 w-full rounded-lg border border-border bg-muted px-3 font-mono text-sm text-muted-foreground"
          />
          <p className="text-xs text-muted-foreground">
            Flag keys cannot be changed after creation.
          </p>
        </div>

        <form.Field
          name="description"
          validators={{
            onChange: ({ value }) =>
              value.length > 500 ? 'Description must be 500 characters or fewer.' : undefined,
          }}
        >
          {(field) => (
            <div className="space-y-2">
              <label htmlFor="flag-description" className="text-sm font-medium">
                Description <span className="text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="flag-description"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                maxLength={500}
                rows={3}
                className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <div className="flex justify-between">
                <p className="text-xs text-muted-foreground">
                  Keep the description short and clear.
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {field.state.value.length}/500
                </p>
              </div>
              {field.state.meta.errors.length > 0 && (
                <p className="text-xs text-destructive">{field.state.meta.errors.join(', ')}</p>
              )}
            </div>
          )}
        </form.Field>
        {
          <div className="space-y-4 rounded-lg bg-muted/40 p-4">
            <form.Field name="enabled">
              {(field) => (
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.checked)}
                    className="mt-0.5 size-4 cursor-pointer accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-medium">Enabled</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Allow this flag to be evaluated as enabled in this environment.
                    </span>
                  </span>
                </label>
              )}
            </form.Field>

            <form.Field name="defaultValue">
              {(field) => (
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.checked)}
                    className="mt-0.5 size-4 cursor-pointer accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-medium">Default value</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Boolean value returned when no targeting rule matches.
                    </span>
                  </span>
                </label>
              )}
            </form.Field>
          </div>
        }
        {apiError && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
            <p className="text-sm text-destructive">{apiError}</p>
          </div>
        )}

        <div className="flex justify-end border-t border-border pt-5">
          <form.Subscribe selector={(formState) => formState.isSubmitting}>
            {(isSubmitting) => (
              <button
                type="submit"
                disabled={isSubmitting || mutation.isPending}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting || mutation.isPending ? 'Saving...' : 'Save changes'}
              </button>
            )}
          </form.Subscribe>
        </div>
      </form>
    </section>
  );
}

export default function FlagDetailsPage() {
  const params = useParams<{ flagKey: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state } = useAuth();
  const queryClient = useQueryClient();
  const [deleteError, setDeleteError] = useState('');

  const deleteMutation = useMutation({
    mutationFn: () => deleteFlag(organizationId, projectId, requestedEnvironmentId, flagKey),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });

      router.push(`/projects/${projectId}?environmentId=${requestedEnvironmentId}`);
    },

    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        setDeleteError(
          Array.isArray(message)
            ? message.join(', ')
            : (message ?? 'Unable to archive feature flag. Please try again.'),
        );
        return;
      }

      setDeleteError('Something went wrong. Please try again.');
    },
  });

  const flagKey = params.flagKey;
  const organizationId = searchParams.get('organizationId') ?? '';
  const projectId = searchParams.get('projectId') ?? '';
  const requestedEnvironmentId = searchParams.get('environmentId') ?? '';

  const memberships = state.kind === 'authenticated' ? state.memberships : [];
  const organizationIds = memberships.map((membership) => membership.organizationId);

  const projectsQuery = useProjects(organizationIds);
  const project = projectsQuery.data?.find(
    (item) => item.id === projectId && item.organizationId === organizationId,
  );

  const environmentsQuery = useEnvironments(
    project ? organizationId : '',
    project ? projectId : '',
  );

  const environments = (environmentsQuery.data ?? []).filter(
    (environment) => !environment.archivedAt,
  );

  const selectedEnvironment = environments.find(
    (environment) => environment.id === requestedEnvironmentId,
  );

  const flagQuery = useFlagDetail(
    project ? organizationId : '',
    project ? projectId : '',
    selectedEnvironment?.id ?? '',
    flagKey,
  );

  const handleEnvironmentChange = (environmentId: string) => {
    router.replace(
      `/flags/${encodeURIComponent(flagKey)}?organizationId=${organizationId}&projectId=${projectId}&environmentId=${environmentId}`,
      { scroll: false },
    );
  };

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
          <Link href="/flags" className="text-sm font-medium text-primary hover:underline">
            Back to feature flags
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

  if (environments.length === 0) {
    return (
      <DashboardEmptyState
        icon={<Flag />}
        title="No active environments"
        description="This project does not have any active environments."
        action={
          <Link
            href={`/projects/${projectId}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to project
          </Link>
        }
      />
    );
  }

  if (!selectedEnvironment) {
    return (
      <DashboardEmptyState
        icon={<Flag />}
        title="Environment not found"
        description="The selected environment could not be found in this project."
        action={
          <Link
            href={`/projects/${projectId}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to project
          </Link>
        }
      />
    );
  }

  if (flagQuery.isLoading) {
    return <DashboardLoadingState />;
  }

  if (flagQuery.isError || !flagQuery.data) {
    return (
      <DashboardErrorState
        title="Unable to load feature flag"
        description="We could not load this feature flag. Please try again."
        onRetry={() => {
          void flagQuery.refetch();
        }}
      />
    );
  }

  const { flag, config, rules } = flagQuery.data;

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <div>
        <Link
          href={`/projects/${projectId}?environmentId=${selectedEnvironment.id}`}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          {project.name}
        </Link>

        <DashboardPageHeader title={flag.name} description={flag.key} />
      </div>

      <section className="w-full max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6">
        <div>
          <h2 className="text-base font-semibold">Flag details</h2>
          <p className="mt-1 text-sm text-muted-foreground">Information about this feature flag.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Project</p>
            <p className="mt-1 text-sm font-medium">{project.name}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Environment</p>
            <select
              value={selectedEnvironment.id}
              onChange={(event) => handleEnvironmentChange(event.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-primary"
            >
              {environments.map((environment) => (
                <option key={environment.id} value={environment.id}>
                  {environment.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Flag key</p>
            <p className="mt-1 break-all font-mono text-sm">{flag.key}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Type</p>
            <p className="mt-1 text-sm font-medium">Boolean</p>
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Description</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{flag.description || 'No description'}</p>
        </div>

        <div className="border-t border-border pt-5">
          {config ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                  <span
                    className={`size-2 rounded-full ${
                      config.enabled ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                    }`}
                  />
                  {config.enabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Default value</p>
                <p className="mt-1 text-sm font-medium">{config.defaultValue ? 'True' : 'False'}</p>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium">Not configured</p>
              <p className="mt-1 text-sm text-muted-foreground">
                This flag does not have a configuration for the selected environment.
              </p>
            </div>
          )}
        </div>
      </section>

      <Can
        organizationId={organizationId}
        permission="flag:edit"
        fallback={
          <p className="text-sm text-muted-foreground">
            You do not have permission to edit this feature flag.
          </p>
        }
      >
        <EditFlagForm
          key={`${flag.updatedAt}-${config?.environmentId}`}
          organizationId={organizationId}
          projectId={projectId}
          environmentId={selectedEnvironment.id}
          flagKey={flagKey}
          initialValues={{
            name: flag.name,
            description: flag.description ?? '',
            enabled: config?.enabled ?? false,
            defaultValue: config?.defaultValue ?? false,
          }}
        />
      </Can>
      <DeploymentPanel
        organizationId={organizationId}
        projectId={projectId}
        environmentId={selectedEnvironment.id}
        environmentName={selectedEnvironment.name}
        flagKey={flagKey}
      />
      <RuleManagement
        organizationId={organizationId}
        projectId={projectId}
        environmentId={selectedEnvironment.id}
        flagKey={flagKey}
        hasConfig={config !== null}
        rules={rules}
      />
      <Can organizationId={organizationId} permission="flag:delete">
        <section className="w-full max-w-2xl space-y-4 rounded-xl border border-destructive/20 bg-card p-6">
          <div>
            <h2 className="text-base font-semibold">Danger zone</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Archive this feature flag. It will no longer be available as an active flag.
            </p>
          </div>

          {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}

          <div className="flex justify-end border-t border-border pt-5">
            <AlertDialog.Root>
              <AlertDialog.Trigger asChild>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Archive flag
                </button>
              </AlertDialog.Trigger>

              <AlertDialog.Portal>
                <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

                <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
                  <AlertDialog.Title className="text-base font-semibold">
                    Archive feature flag?
                  </AlertDialog.Title>

                  <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">
                    Are you sure you want to archive &quot;{flag.name}&quot;? It will no longer be
                    available as an active flag. You can restore it later from archived flags.
                  </AlertDialog.Description>

                  {deleteError && <p className="mt-4 text-sm text-destructive">{deleteError}</p>}

                  <div className="mt-6 flex justify-end gap-3">
                    <AlertDialog.Cancel asChild>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        className="h-9 rounded-lg cursor-pointer border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </AlertDialog.Cancel>

                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        setDeleteError('');
                        deleteMutation.mutate();
                      }}
                      className="h-9 rounded-lg cursor-pointer bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deleteMutation.isPending ? 'Archiving...' : 'Archive flag'}
                    </button>
                  </div>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>
          </div>
        </section>
      </Can>
    </div>
  );
}
