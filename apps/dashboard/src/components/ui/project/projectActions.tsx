'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertDialog, Dialog, DropdownMenu } from 'radix-ui';
import { Archive, MoreHorizontal, Pencil } from 'lucide-react';
import axios from 'axios';

import { Can } from '@/components/ui/auth/can';
import { archiveProject, renameProject } from '@/lib/dashboardApi';
import { renameProjectSchema } from '@/features/project/schema/project.schema';
import type { ProjectResponse } from '@/types/project';

type ProjectActionsProps = {
  project: ProjectResponse;
  variant: 'menu' | 'buttons';
  onArchived?: () => void;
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

export function ProjectActions({ project, variant, onArchived }: ProjectActionsProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [renameOpen, setRenameOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const invalidateProjectQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const renameMutation = useMutation({
    mutationFn: (values: { name: string; slug: string }) =>
      renameProject(project.organizationId, project.id, values),
    onSuccess: async () => {
      await invalidateProjectQueries();
      setRenameOpen(false);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveProject(project.organizationId, project.id),
    onSuccess: async () => {
      await invalidateProjectQueries();
      setArchiveOpen(false);

      if (onArchived) {
        onArchived();
      } else {
        router.push('/projects');
      }
    },
  });

  const form = useForm({
    defaultValues: {
      name: project.name,
      slug: project.slug,
    },
    validators: {
      onSubmit: renameProjectSchema,
    },
    onSubmit: async ({ value }) => {
      await renameMutation.mutateAsync(value);
    },
  });

  const openRename = () => {
    form.setFieldValue('name', project.name);
    form.setFieldValue('slug', project.slug);
    renameMutation.reset();
    setRenameOpen(true);
  };

  const openArchive = () => {
    archiveMutation.reset();
    setArchiveOpen(true);
  };

  return (
    <Can organizationId={project.organizationId} permission="project:rename">
      <>
        {variant === 'menu' ? (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${project.name}`}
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
                  onSelect={openArchive}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-destructive outline-none hover:bg-muted focus:bg-muted"
                >
                  <Archive className="size-4" />
                  Archive
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openRename}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Pencil className="size-4" />
              Rename
            </button>

            <button
              type="button"
              onClick={openArchive}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-destructive/30 px-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <Archive className="size-4" />
              Archive
            </button>
          </div>
        )}

        <Dialog.Root open={renameOpen} onOpenChange={setRenameOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
              <Dialog.Title className="text-lg font-semibold text-foreground">
                Rename project
              </Dialog.Title>

              <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                Update the name and slug of {project.name}.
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
                      <label htmlFor={`${project.id}-name`} className="text-sm font-medium">
                        Project name
                      </label>

                      <input
                        id={`${project.id}-name`}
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
                      <label htmlFor={`${project.id}-slug`} className="text-sm font-medium">
                        Project slug
                      </label>

                      <input
                        id={`${project.id}-slug`}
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
                    {getErrorMessage(renameMutation.error, 'Unable to rename project.')}
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => setRenameOpen(false)}
                    disabled={renameMutation.isPending}
                    className="h-9 cursor-pointer rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={renameMutation.isPending}
                    className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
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
                Archive project?
              </AlertDialog.Title>

              <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
                This will archive{' '}
                <span className="font-medium text-foreground">{project.name}</span>. It will no
                longer appear in your active projects.
              </AlertDialog.Description>

              {archiveMutation.isError && (
                <p className="mt-4 text-sm text-destructive">
                  {getErrorMessage(archiveMutation.error, 'Unable to archive project.')}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <AlertDialog.Cancel asChild>
                  <button
                    type="button"
                    disabled={archiveMutation.isPending}
                    className="h-9 cursor-pointer rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </AlertDialog.Cancel>

                <button
                  type="button"
                  onClick={() => archiveMutation.mutate()}
                  disabled={archiveMutation.isPending}
                  className="h-9 cursor-pointer rounded-lg bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {archiveMutation.isPending ? 'Archiving...' : 'Archive project'}
                </button>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </>
    </Can>
  );
}
