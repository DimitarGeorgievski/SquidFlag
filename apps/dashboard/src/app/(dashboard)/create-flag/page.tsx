'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { ArrowLeft, Flag } from 'lucide-react';
import axios from 'axios';

import { useAuth } from '@/contexts/AuthContext';
import { useProjects, useEnvironments } from '@/hooks/useDashboard';
import { createFlag } from '@/lib/dashboardApi';
import { createFlagSchema } from '@/features/flag/schema/flag.schema';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { Can } from '@/components/ui/auth/can';

type CreateFlagVariables = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  name: string;
  key: string;
  description?: string;
  enabled: boolean;
  defaultValue: boolean;
};

export default function CreateFlagPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { state } = useAuth();

  const memberships = useMemo(
    () => (state.kind === 'authenticated' ? state.memberships : []),
    [state],
  );

  const organizationIds = useMemo(
    () => memberships.map((membership) => membership.organizationId),
    [memberships],
  );

  const [selectedOrganizationId, setSelectedOrganizationId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState('');
  const [apiError, setApiError] = useState('');

  const organizationId =
    memberships.find((membership) => membership.organizationId === selectedOrganizationId)
      ?.organizationId ??
    memberships[0]?.organizationId ??
    '';

  const projectsQuery = useProjects(organizationIds);

  const projects = (projectsQuery.data ?? []).filter(
    (project) => project.organizationId === organizationId && !project.archivedAt,
  );

  const projectId =
    projects.find((project) => project.id === selectedProjectId)?.id ?? projects[0]?.id ?? '';

  const environmentsQuery = useEnvironments(organizationId, projectId);

  const environments = (environmentsQuery.data ?? []).filter(
    (environment) => !environment.archivedAt,
  );

  const environmentId =
    environments.find((environment) => environment.id === selectedEnvironmentId)?.id ??
    environments[0]?.id ??
    '';

  const mutation = useMutation({
    mutationFn: (values: CreateFlagVariables) =>
      createFlag(values.organizationId, values.projectId, values.environmentId, {
        name: values.name,
        key: values.key,
        description: values.description || undefined,
        enabled: values.enabled,
        defaultValue: values.defaultValue,
      }),

    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });
      router.push(`/projects/${variables.projectId}?environmentId=${variables.environmentId}`);
    },

    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;
        setApiError(
          Array.isArray(message)
            ? message.join(', ')
            : (message ?? 'Unable to create feature flag. Please try again.'),
        );
        return;
      }
      setApiError('Something went wrong. Please try again.');
    },
  });

  const form = useForm({
    defaultValues: {
      name: '',
      key: '',
      description: '',
      enabled: false,
      defaultValue: false,
    },

    onSubmit: async ({ value }) => {
      const result = createFlagSchema.safeParse(value);

      if (!result.success || !organizationId || !projectId || !environmentId) {
        return;
      }

      setApiError('');

      try {
        await mutation.mutateAsync({
          organizationId,
          projectId,
          environmentId,
          ...result.data,
        });
      } catch {
        return;
      }
    },
  });

  if (state.kind === 'loading' || projectsQuery.isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Loading project information...</div>;
  }

  if (state.kind !== 'authenticated' || projectsQuery.isError) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        Unable to load your organization and project information.
      </div>
    );
  }

  if (memberships.length === 0) {
    return (
      <div className="mx-auto w-full max-w-300 space-y-6">
        <DashboardPageHeader
          title="Create feature flag"
          description="Create a boolean feature flag for one of your environments."
        />

        <div className="rounded-xl border border-border px-6 py-12 text-center">
          <Flag className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-4 text-sm font-semibold">No organizations available</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create an organization and project before creating a feature flag.
          </p>
          <Link
            href="/create-organization"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Create organization
          </Link>
        </div>
      </div>
    );
  }

  if (projectsQuery.isSuccess && projects.length === 0) {
    return (
      <div className="mx-auto w-full max-w-300 space-y-6">
        <DashboardPageHeader
          title="Create feature flag"
          description="Create a boolean feature flag for one of your environments."
        />

        <div className="rounded-xl border border-border px-6 py-12 text-center">
          <h2 className="text-sm font-semibold">No projects available</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a project in this organization before creating a feature flag.
          </p>
          <Link
            href="/create-project"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Create project
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Create feature flag"
        description="Create a boolean feature flag in one of your project environments."
        actions={
          <Link
            href="/flags"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
        }
      />

      <Can
        organizationId={organizationId}
        permission="flag:create"
        fallback={
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-sm font-semibold">Permission required</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You do not have permission to create feature flags in this organization.
            </p>
          </div>
        }
      >
        <div className="max-w-2xl rounded-xl border border-border bg-card p-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
            className="space-y-6"
          >
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold">Where should this flag live?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Select the organization, project, and environment.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="organization" className="text-sm font-medium">
                  Organization
                </label>
                <select
                  id="organization"
                  value={organizationId}
                  onChange={(event) => {
                    setSelectedOrganizationId(event.target.value);
                    setSelectedProjectId('');
                    setSelectedEnvironmentId('');
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                >
                  {memberships.map((membership) => (
                    <option key={membership.organizationId} value={membership.organizationId}>
                      {membership.organizationName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="project" className="text-sm font-medium">
                  Project
                </label>
                <select
                  id="project"
                  value={projectId}
                  onChange={(event) => {
                    setSelectedProjectId(event.target.value);
                    setSelectedEnvironmentId('');
                  }}
                  disabled={projects.length === 0}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary disabled:opacity-50"
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="environment" className="text-sm font-medium">
                  Environment
                </label>
                <select
                  id="environment"
                  value={environmentId}
                  onChange={(event) => setSelectedEnvironmentId(event.target.value)}
                  disabled={environments.length === 0 || environmentsQuery.isLoading}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary disabled:opacity-50"
                >
                  {environments.map((environment) => (
                    <option key={environment.id} value={environment.id}>
                      {environment.name}
                    </option>
                  ))}
                </select>

                {environmentsQuery.isError && (
                  <p className="text-xs text-destructive">
                    Unable to load environments for this project.
                  </p>
                )}

                {environmentsQuery.isSuccess && environments.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    This project does not have any active environments yet.
                  </p>
                )}
              </div>
            </section>

            <div className="border-t border-border" />

            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold">Flag details</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Configure the name, key, and initial boolean values.
                </p>
              </div>

              <form.Field
                name="name"
                validators={{
                  onBlur: ({ value }) => {
                    const result = createFlagSchema.shape.name.safeParse(value);
                    return result.success ? undefined : result.error.issues[0]?.message;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-medium">
                      Flag name
                    </label>
                    <input
                      id="name"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="New checkout"
                      maxLength={100}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
                    />
                    {field.state.meta.errors.length > 0 && (
                      <p className="text-xs text-destructive">
                        {field.state.meta.errors.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field
                name="key"
                validators={{
                  onBlur: ({ value }) => {
                    const result = createFlagSchema.shape.key.safeParse(value);
                    return result.success ? undefined : result.error.issues[0]?.message;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor="key" className="text-sm font-medium">
                      Flag key
                    </label>
                    <input
                      id="key"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value.toLowerCase())}
                      placeholder="new-checkout"
                      maxLength={63}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
                    />
                    <p className="text-xs text-muted-foreground">
                      Lowercase letters, numbers, and hyphens. Maximum 63 characters.
                    </p>
                    {field.state.meta.errors.length > 0 && (
                      <p className="text-xs text-destructive">
                        {field.state.meta.errors.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field
                name="description"
                validators={{
                  onChange: ({ value }) =>
                    value.length > 500 ? 'Description must be 500 characters or fewer.' : undefined,
                }}
              >
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor="description" className="text-sm font-medium">
                      Description <span className="text-muted-foreground">(optional)</span>
                    </label>

                    <textarea
                      id="description"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="Describe what this feature flag controls..."
                      maxLength={500}
                      rows={3}
                      className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
                    />

                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        Keep the description short and clear.
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {field.state.value.length}/500
                      </p>
                    </div>

                    {field.state.meta.errors.length > 0 && (
                      <p className="text-xs text-destructive">
                        {field.state.meta.errors.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <div className="space-y-4 rounded-lg bg-muted/40 p-4">
                <form.Field name="enabled">
                  {(field) => (
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.checked)}
                        className="mt-0.5 cursor-pointer size-4 accent-primary"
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
                        className="mt-0.5 cursor-pointer size-4 accent-primary"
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
            </section>

            {apiError && (
              <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
                <p className="text-sm text-destructive">{apiError}</p>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Link
                href="/flags"
                className="inline-flex h-9 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
              >
                Cancel
              </Link>

              <form.Subscribe selector={(formState) => formState.isSubmitting}>
                {(isSubmitting) => (
                  <button
                    type="submit"
                    disabled={
                      isSubmitting ||
                      mutation.isPending ||
                      !organizationId ||
                      !projectId ||
                      !environmentId ||
                      environmentsQuery.isLoading
                    }
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting || mutation.isPending ? 'Creating...' : 'Create flag'}
                  </button>
                )}
              </form.Subscribe>
            </div>
          </form>
        </div>
      </Can>
    </div>
  );
}
