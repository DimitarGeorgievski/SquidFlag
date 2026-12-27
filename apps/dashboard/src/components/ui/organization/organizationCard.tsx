'use client';

import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertDialog, Dialog, DropdownMenu } from 'radix-ui';
import { Archive, Building2, MoreHorizontal, Pencil } from 'lucide-react';
import axios from 'axios';

import { Can } from '@/components/ui/auth/can';
import { archiveOrganization, renameOrganization } from '@/lib/dashboardApi';
import { createOrganizationSchema } from '@/features/organization/schema/organization.schema';

type OrganizationCardProps = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === 'string') {
      return message;
    }

    if (Array.isArray(message)) {
      return message.join(', ');
    }
  }

  return fallback;
}

export function OrganizationCard({ id, name, slug, role }: OrganizationCardProps) {
  const queryClient = useQueryClient();
  const [renameOpen, setRenameOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const invalidateOrganizationQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['organizations', 'archived'] }),
    ]);
  };

  const renameMutation = useMutation({
    mutationFn: (values: { name: string; slug: string }) => renameOrganization(id, values),
    onSuccess: async () => {
      await invalidateOrganizationQueries();
      setRenameOpen(false);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveOrganization(id),
    onSuccess: async () => {
      await invalidateOrganizationQueries();
      setArchiveOpen(false);
    },
  });

  const form = useForm({
    defaultValues: {
      name,
      slug,
    },
    validators: {
      onSubmit: createOrganizationSchema,
    },
    onSubmit: async ({ value }) => {
      await renameMutation.mutateAsync(value);
    },
  });

  const openRename = () => {
    form.setFieldValue('name', name);
    form.setFieldValue('slug', slug);
    renameMutation.reset();
    setRenameOpen(true);
  };

  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted/40">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Building2 className="size-5" />
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{name}</h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">{slug}</p>
          <p className="mt-1 text-xs text-muted-foreground">{role}</p>
        </div>
      </div>

      <Can organizationId={id} permission="organization:rename">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${name}`}
              className="ml-3 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <MoreHorizontal className="size-4 cursor-pointer" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-40 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
            >
              <DropdownMenu.Item
                onSelect={openRename}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none hover:bg-muted focus:bg-muted"
              >
                <Pencil className="size-4" />
                Rename
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 h-px bg-border" />

              <DropdownMenu.Item
                onSelect={() => {
                  archiveMutation.reset();
                  setArchiveOpen(true);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-destructive outline-none hover:bg-muted focus:bg-muted"
              >
                <Archive className="size-4" />
                Archive
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </Can>

      <Dialog.Root open={renameOpen} onOpenChange={setRenameOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <Dialog.Title className="text-lg font-semibold text-foreground">
              Rename organization
            </Dialog.Title>

            <Dialog.Description className="mt-1 text-sm text-muted-foreground">
              Update the name and slug of {name}.
            </Dialog.Description>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                form.handleSubmit();
              }}
              className="mt-6 space-y-5"
            >
              <form.Field name="name">
                {(field) => (
                  <div className="space-y-2">
                    <label htmlFor={`${id}-name`} className="text-sm font-medium">
                      Organization name
                    </label>

                    <input
                      id={`${id}-name`}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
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
                    <label htmlFor={`${id}-slug`} className="text-sm font-medium">
                      Organization slug
                    </label>

                    <input
                      id={`${id}-slug`}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      maxLength={63}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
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

              {renameMutation.isError && (
                <p className="text-sm text-destructive">
                  {getErrorMessage(renameMutation.error, 'Unable to rename organization.')}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setRenameOpen(false)}
                  disabled={renameMutation.isPending}
                  className="h-9 rounded-lg cursor-pointer border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={renameMutation.isPending}
                  className="h-9 rounded-lg cursor-pointer bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {renameMutation.isPending ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <AlertDialog.Root open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold text-foreground">
              Archive organization?
            </AlertDialog.Title>

            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              This will archive <span className="font-medium text-foreground">{name}</span>. It will
              no longer appear in your active organizations.
            </AlertDialog.Description>

            {archiveMutation.isError && (
              <p className="mt-4 text-sm text-destructive">
                {getErrorMessage(archiveMutation.error, 'Unable to archive organization.')}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button
                  type="button"
                  disabled={archiveMutation.isPending}
                  className="h-9 rounded-lg cursor-pointer border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
              </AlertDialog.Cancel>

              <button
                type="button"
                onClick={() => archiveMutation.mutate()}
                disabled={archiveMutation.isPending}
                className="h-9 rounded-lg cursor-pointer bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {archiveMutation.isPending ? 'Archiving...' : 'Archive organization'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
