'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import axios from 'axios';

import { createOrganization } from '@/lib/dashboardApi';
import { createOrganizationSchema } from '@/features/organization/schema/organization.schema';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';

export default function CreateOrganizationPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createOrganization,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      router.push('/create-project');
    },
  });

  const form = useForm({
    defaultValues: {
      name: '',
      slug: '',
    },
    validators: {
      onSubmit: createOrganizationSchema,
    },
    onSubmit: async ({ value }) => {
      await mutation.mutateAsync(value);
    },
  });

  return (
    <div className="mx-auto w-full max-w-300 space-y-8">
      <DashboardPageHeader
        title="Create organization"
        description="Create an organization to manage your projects and collaborate with your team."
        actions={
          <Link
            href="/create-project"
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
          <form.Field name="name">
            {(field) => (
              <div className="space-y-2">
                <label htmlFor={field.name} className="text-sm font-medium text-foreground">
                  Organization name
                </label>

                <input
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="My organization"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />

                {field.state.meta.errors.map((error, index) => (
                  <p key={index} className="text-xs text-destructive">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="slug">
            {(field) => (
              <div className="space-y-2">
                <label htmlFor={field.name} className="text-sm font-medium text-foreground">
                  Organization slug
                </label>

                <input
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="my-organization"
                  maxLength={63}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />

                <p className="text-xs text-muted-foreground">
                  Lowercase letters, numbers, and hyphens. Maximum 63 characters.
                </p>

                {field.state.meta.errors.map((error, index) => (
                  <p key={index} className="text-xs text-destructive">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          {mutation.isError && (
            <p className="text-sm text-destructive">
              {axios.isAxiosError(mutation.error)
                ? (mutation.error.response?.data?.message ??
                  'Unable to create organization. Please try again.')
                : 'Something went wrong. Please try again.'}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <Link
              href="/create-project"
              className="inline-flex h-9 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mutation.isPending ? 'Creating...' : 'Create organization'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
