'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertDialog, DropdownMenu } from 'radix-ui';
import { MoreHorizontal, RotateCcw } from 'lucide-react';
import type { AxiosError } from 'axios';
import { Can } from '@/components/ui/auth/can';
import type { GlobalFlagItem } from '@/types/flag';

type ApiError = {
  message?: string | string[];
};

type GlobalFlagCardProps = {
  item: GlobalFlagItem;
  showRestore?: boolean;
  isRestoring?: boolean;
  onRestore?: (item: GlobalFlagItem) => void;
  restoreError?: AxiosError<ApiError> | null;
  onRestoreDialogOpen?: () => void;
};

function getErrorMessage(error: AxiosError<ApiError> | null | undefined, fallback: string) {
  const message = error?.response?.data?.message;

  if (typeof message === 'string') {
    return message;
  }

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return fallback;
}

export function GlobalFlagCard({
  item,
  showRestore = false,
  isRestoring = false,
  onRestore,
  onRestoreDialogOpen,
  restoreError,
}: GlobalFlagCardProps) {
  const [restoreOpen, setRestoreOpen] = useState(false);

  const firstEnvironment = item.environments[0];

  const href = firstEnvironment
    ? `/flags/${encodeURIComponent(item.flag.key)}?organizationId=${item.flag.organizationId}&projectId=${item.flag.projectId}&environmentId=${firstEnvironment.id}`
    : undefined;

  return (
    <div className="relative grid gap-4 px-5 py-4 transition-colors hover:bg-muted/30 lg:grid-cols-[1.1fr_1fr_1.5fr_1fr_2fr_auto] lg:items-center">
      {href && (
        <Link
          href={href}
          aria-label={`Open ${item.flag.name}`}
          className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        />
      )}

      <div className="pointer-events-none min-w-0">
        <p className="text-base font-medium">{item.flag.name}</p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="break-all font-mono text-sm">{item.flag.key}</p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="line-clamp-2 wrap-break-word text-base text-muted-foreground">
          {item.flag.description
            ? item.flag.description.length > 120
              ? `${item.flag.description.slice(0, 120).trimEnd()}...`
              : item.flag.description
            : 'No description'}
        </p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="text-base">{item.projectName}</p>
      </div>

      <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-3">
        {item.environments.map((environment) => {
          const status =
            environment.enabled === null
              ? 'Not configured'
              : environment.enabled
                ? 'Enabled'
                : 'Disabled';

          const statusColor =
            environment.enabled === null
              ? 'bg-muted-foreground/30'
              : environment.enabled
                ? 'bg-emerald-500'
                : 'bg-muted-foreground/40';

          return (
            <Link
              key={environment.id}
              href={`/flags/${encodeURIComponent(item.flag.key)}?organizationId=${item.flag.organizationId}&projectId=${item.flag.projectId}&environmentId=${environment.id}`}
              className="min-w-24 space-y-1 rounded-md transition-colors hover:bg-muted/50"
            >
              <p className="text-sm font-medium text-muted-foreground">{environment.name}</p>

              <div className="flex items-center gap-2">
                <span className={`size-2 shrink-0 rounded-full ${statusColor}`} />
                <span className="text-sm">{status}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {showRestore && (
        <div className="relative z-20 flex justify-end">
          <Can organizationId={item.flag.organizationId} permission="flag:edit">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for ${item.flag.name}`}
                  className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-40 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
                >
                  <DropdownMenu.Item
                    disabled={!firstEnvironment || isRestoring}
                    onSelect={() => {
                      onRestoreDialogOpen?.();
                      setRestoreOpen(true);
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none hover:bg-muted focus:bg-muted disabled:pointer-events-none disabled:opacity-50"
                  >
                    <RotateCcw className="size-4" />
                    Restore
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </Can>
        </div>
      )}

      <AlertDialog.Root
        open={restoreOpen}
        onOpenChange={(open) => {
          if (!isRestoring) {
            setRestoreOpen(open);
          }
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold text-foreground">
              Restore feature flag?
            </AlertDialog.Title>

            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              This will restore{' '}
              <span className="font-medium text-foreground">{item.flag.name}</span>. It will appear
              in your active feature flags again. Restoring does not automatically publish the flag.
            </AlertDialog.Description>

            {restoreError && (
              <p className="mt-4 text-sm text-destructive">
                {getErrorMessage(restoreError, 'Unable to restore feature flag.')}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button
                  type="button"
                  disabled={isRestoring}
                  className="h-9 cursor-pointer rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
              </AlertDialog.Cancel>

              <button
                type="button"
                onClick={() => {
                  if (firstEnvironment) {
                    onRestore?.(item);
                  }
                }}
                disabled={isRestoring || !firstEnvironment}
                className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRestoring ? 'Restoring...' : 'Restore flag'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
