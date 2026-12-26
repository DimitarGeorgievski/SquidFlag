'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import axios from 'axios';

import { useAuth } from '@/contexts/AuthContext';
import { createProject } from '@/lib/dashboardApi';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { createProjectSchema } from '@/features/project/schema/project.schema';

type CreateProjectVariables = {
  organizationId: string;
  name: string;
  slug: string;
};

export default function CreateProjectPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { state } = useAuth();

  const memberships = state.kind === 'authenticated' ? state.memberships : [];

  const [apiError, setApiError] = useState('');

  const mutation = useMutation({
    mutationFn: ({ organizationId, name, slug }: CreateProjectVariables) =>
      createProject(organizationId, {
        name,
        slug,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });

      router.push('/projects');
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        setApiError(error.response?.data?.message ?? 'Unable to create project. Please try again.');
      } else {
        setApiError('Something went wrong. Please try again.');
      }
    },
  });

  const form = useForm({
    defaultValues: {
      organizationId: memberships[0]?.organizationId ?? '',
      name: '',
      slug: '',
    },
    onSubmit: async ({ value }) => {
      setApiError('');

      try {
        await mutation.mutateAsync({
          organizationId: value.organizationId,
          name: value.name.trim(),
          slug: value.slug,
        });
      } catch {
        return;
      }
    },
  });

  if (memberships.length === 0) {
    return (
      <div className="mx-auto w-full max-w-300 space-y-6">
        <DashboardPageHeader
          title="Create project"
          description="Create a new project in your organization."
        />

        <div className="rounded-xl border border-border px-6 py-12 text-center">
          <FolderKanban className="mx-auto size-8 text-muted-foreground" />

          <h2 className="mt-4 text-sm font-semibold">No organizations available</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Create an organization first before creating your project.
          </p>

          <Link
            href="/create-organization"
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Create organization
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Create project"
        description="Create a new project to organize your feature flags."
        actions={
          <Link
            href="/projects"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
        }
      />

      <div className="max-w-2xl rounded-xl border border-border bg-card p-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-6"
        >
          <form.Field name="organizationId">
            {(field) => (
              <div className="space-y-2">
                <label htmlFor="organization" className="text-sm font-medium text-foreground">
                  Organization
                </label>

                <select
                  id="organization"
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  required
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-primary"
                >
                  {memberships.map((membership) => (
                    <option key={membership.organizationId} value={membership.organizationId}>
                      {membership.organizationName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </form.Field>

          <form.Field
            name="name"
            validators={{
              onBlur: ({ value }) => {
                const result = createProjectSchema.safeParse({
                  name: value,
                  slug: form.state.values.slug,
                });

                return result.success
                  ? undefined
                  : result.error.issues.find((issue) => issue.path[0] === 'name')?.message;
              },
              onSubmit: ({ value }) => {
                const result = createProjectSchema.safeParse({
                  name: value,
                  slug: form.state.values.slug,
                });

                return result.success
                  ? undefined
                  : result.error.issues.find((issue) => issue.path[0] === 'name')?.message;
              },
            }}
          >
            {(field) => (
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium text-foreground">
                  Project name
                </label>

                <input
                  id="name"
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="My project"
                  maxLength={100}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />

                {field.state.meta.errors[0] && (
                  <p className="text-xs text-destructive">{field.state.meta.errors[0]}</p>
                )}
              </div>
            )}
          </form.Field>

          <form.Field
            name="slug"
            validators={{
              onBlur: ({ value }) => {
                const result = createProjectSchema.safeParse({
                  name: form.state.values.name,
                  slug: value,
                });

                return result.success
                  ? undefined
                  : result.error.issues.find((issue) => issue.path[0] === 'slug')?.message;
              },
              onSubmit: ({ value }) => {
                const result = createProjectSchema.safeParse({
                  name: form.state.values.name,
                  slug: value,
                });

                return result.success
                  ? undefined
                  : result.error.issues.find((issue) => issue.path[0] === 'slug')?.message;
              },
            }}
          >
            {(field) => (
              <div className="space-y-2">
                <label htmlFor="slug" className="text-sm font-medium text-foreground">
                  Project slug
                </label>

                <input
                  id="slug"
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="my-project"
                  maxLength={63}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />

                <p className="text-xs text-muted-foreground">
                  Lowercase letters, numbers, and hyphens. Maximum 63 characters.
                </p>

                {field.state.meta.errors[0] && (
                  <p className="text-xs text-destructive">{field.state.meta.errors[0]}</p>
                )}
              </div>
            )}
          </form.Field>

          {apiError && <p className="text-sm text-destructive">{apiError}</p>}

          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <Link
              href="/projects"
              className="inline-flex h-9 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
            >
              Cancel
            </Link>

            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <button
                  type="submit"
                  disabled={isSubmitting || mutation.isPending || !form.state.values.organizationId}
                  className="inline-flex h-9 items-center cursor-pointer justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting || mutation.isPending ? 'Creating...' : 'Create project'}
                </button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </div>
    </div>
  );
}
