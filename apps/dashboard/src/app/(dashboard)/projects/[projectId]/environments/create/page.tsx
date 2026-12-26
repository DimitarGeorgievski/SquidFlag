'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { ArrowLeft, Layers } from 'lucide-react';
import axios from 'axios';

import { useAuth } from '@/contexts/AuthContext';
import { useProjects } from '@/hooks/useDashboard';
import { createEnvironment } from '@/lib/dashboardApi';
import { createEnvironmentSchema } from '@/features/environment/schema/environment.schema';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { Can } from '@/components/ui/auth/can';
import { Button } from '@/components/ui/button';

export default function CreateEnvironmentPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const router = useRouter();
  const queryClient = useQueryClient();
  const { state } = useAuth();
  const [error, setError] = useState<string | null>(null);
  
  const memberships = state.kind === 'authenticated' ? state.memberships : [];
  const organizationIds = memberships.map((membership) => membership.organizationId);
  const projectsQuery = useProjects(organizationIds);
  const project = projectsQuery.data?.find((item) => item.id === projectId);
  const organizationId = project?.organizationId ?? '';

  const mutation = useMutation({
    mutationFn: (values: { name: string; key: string }) =>
      createEnvironment(organizationId, projectId, values),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });

      router.push(`/projects/${projectId}`);
    },

    onError: (err) => {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : (message ?? 'Failed to create environment.'),
        );

        return;
      }

      setError('Something went wrong. Please try again.');
    },
  });

  const form = useForm({
    defaultValues: {
      name: '',
      key: '',
    },

    onSubmit: async ({ value }) => {
      const result = createEnvironmentSchema.safeParse(value);

      if (!result.success) {
        return;
      }

      setError(null);
      mutation.mutate(result.data);
    },
  });

  if (state.kind === 'loading' || projectsQuery.isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Loading project...</div>;
  }

  if (state.kind !== 'authenticated' || projectsQuery.isError) {
    return (
      <div className="p-8 text-sm text-muted-foreground">Unable to load project information.</div>
    );
  }

  if (!project) {
    return (
      <div className="p-8">
        <h2 className="text-lg font-semibold">Project not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The project could not be found or you do not have access to it.
        </p>
        <Link
          href="/projects"
          className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        title="Create environment"
        description={`Create a new environment in ${project.name}.`}
      />

      <Can
        organizationId={organizationId}
        permission="environment:create"
        fallback={
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-sm font-semibold">Permission required</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You do not have permission to create environments in this project.
            </p>
          </div>
        }
      >
        <div className="max-w-xl">
          <Link
            href={`/projects/${projectId}`}
            className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to project
          </Link>

          <div className="rounded-lg border border-border bg-card p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-md bg-muted">
                <Layers className="size-5 text-muted-foreground" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">Environment details</h2>
                <p className="text-sm text-muted-foreground">Configure your new environment.</p>
              </div>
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
                    const result = createEnvironmentSchema.shape.name.safeParse(value);

                    return result.success ? undefined : result.error.issues[0]?.message;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor={field.name} className="text-sm font-medium">
                      Environment name
                    </label>

                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="Production"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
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
                    const result = createEnvironmentSchema.shape.key.safeParse(value);

                    return result.success ? undefined : result.error.issues[0]?.message;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor={field.name} className="text-sm font-medium">
                      Environment key
                    </label>

                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value.toLowerCase())}
                      placeholder="production"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 font-mono text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                    />

                    <p className="text-xs text-muted-foreground">
                      Lowercase letters, numbers, and hyphens only.
                    </p>

                    {field.state.meta.errors.length > 0 && (
                      <p className="text-xs text-destructive">
                        {field.state.meta.errors.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              {error && (
                <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
                <Link
                  href={`/projects/${projectId}`}
                  className="inline-flex h-9 items-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  Cancel
                </Link>

                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="inline-flex cursor-pointer h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {mutation.isPending ? 'Creating...' : 'Create environment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </Can>
    </div>
  );
}
