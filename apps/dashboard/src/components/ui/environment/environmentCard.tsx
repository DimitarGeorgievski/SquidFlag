'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertDialog, Dialog, DropdownMenu } from 'radix-ui';
import { Archive, ArrowUpRight, Layers, MoreHorizontal, Pencil } from 'lucide-react';
import axios from 'axios';

import { Can } from '@/components/ui/auth/can';
import { archiveEnvironment, renameEnvironment } from '@/lib/dashboardApi';
import { renameEnvironmentSchema } from '@/features/environment/schema/environment.schema';
import type { EnvironmentResponse } from '@/types/environment';

type EnvironmentCardProps = {
  environment: EnvironmentResponse;
  projectName: string;
  organizationName: string;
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

export function EnvironmentCard({
  environment,
  projectName,
  organizationName,
}: EnvironmentCardProps) {
  const queryClient = useQueryClient();
  const [renameOpen, setRenameOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const invalidateEnvironmentQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      }),
      queryClient.invalidateQueries({
        queryKey: ['environments', 'archived'],
      }),
    ]);
  };

  const renameMutation = useMutation({
    mutationFn: (values: { name: string }) =>
      renameEnvironment(environment.organizationId, environment.projectId, environment.id, values),
    onSuccess: async () => {
      await invalidateEnvironmentQueries();
      setRenameOpen(false);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () =>
      archiveEnvironment(environment.organizationId, environment.projectId, environment.id),
    onSuccess: async () => {
      await invalidateEnvironmentQueries();
      setArchiveOpen(false);
    },
  });

  const form = useForm({
    defaultValues: {
      name: environment.name,
    },
    validators: {
      onSubmit: renameEnvironmentSchema,
    },
    onSubmit: async ({ value }) => {
      await renameMutation.mutateAsync(value);
    },
  });

  const openRename = () => {
    form.setFieldValue('name', environment.name);
    renameMutation.reset();
    setRenameOpen(true);
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Layers className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{environment.name}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">{environment.key}</p>
      </div>

      <div className="hidden min-w-0 text-right pr-0.5 sm:block">
        <p className="truncate text-sm font-medium text-foreground">{projectName}</p>
        <p className="truncate text-xs text-muted-foreground">{organizationName}</p>
      </div>

      <Can organizationId={environment.organizationId} permission="environment:rename">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${environment.name}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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

      <Link
        href={`/projects/${environment.projectId}?environmentId=${environment.id}`}
        aria-label={`Open ${projectName}`}
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-[0.97]"
      >
        <ArrowUpRight className="size-4" />
      </Link>

      <Dialog.Root open={renameOpen} onOpenChange={setRenameOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <Dialog.Title className="text-lg font-semibold text-foreground">
              Rename environment
            </Dialog.Title>

            <Dialog.Description className="mt-1 text-sm text-muted-foreground">
              Update the name of {environment.name}. The environment key will remain unchanged.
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
                    <label htmlFor={`${environment.id}-name`} className="text-sm font-medium">
                      Environment name
                    </label>

                    <input
                      id={`${environment.id}-name`}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      maxLength={100}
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

              {renameMutation.isError && (
                <p className="text-sm text-destructive">
                  {getErrorMessage(renameMutation.error, 'Unable to rename environment.')}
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
              Archive environment?
            </AlertDialog.Title>

            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              This will archive{' '}
              <span className="font-medium text-foreground">{environment.name}</span>. It will no
              longer appear in your active environments.
            </AlertDialog.Description>

            {archiveMutation.isError && (
              <p className="mt-4 text-sm text-destructive">
                {getErrorMessage(archiveMutation.error, 'Unable to archive environment.')}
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
                {archiveMutation.isPending ? 'Archiving...' : 'Archive environment'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
