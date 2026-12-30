'use client';

import { useState } from 'react';
import { AlertDialog } from 'radix-ui';
import {
  useDeploymentStatus,
  useDeploymentHistory,
  usePublishDeployment,
  useDiscardDeployment,
  useRevertDeployment,
} from '@/hooks/useDashboard';
import { Can } from '../auth/can';

type DeploymentPanelProps = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  environmentName: string;
  flagKey: string;
};

type DeploymentAction =
  { type: 'publish' } | { type: 'discard' } | { type: 'revert'; version: number };

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = error.response;

    if (typeof response === 'object' && response !== null && 'data' in response) {
      const data = response.data;

      if (typeof data === 'object' && data !== null && 'message' in data) {
        const message = data.message;

        if (Array.isArray(message)) {
          return message.join(', ');
        }

        if (typeof message === 'string') {
          return message;
        }
      }
    }
  }

  return 'Something went wrong. Please try again.';
}

function formatDate(value: string | null) {
  if (!value) return 'Unknown';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function DeploymentPanel({
  organizationId,
  projectId,
  environmentId,
  environmentName,
  flagKey,
}: DeploymentPanelProps) {
  const [action, setAction] = useState<DeploymentAction | null>(null);
  const [apiError, setApiError] = useState('');

  const statusQuery = useDeploymentStatus(organizationId, projectId, environmentId);
  const historyQuery = useDeploymentHistory(organizationId, projectId, environmentId);
  const publishMutation = usePublishDeployment();
  const discardMutation = useDiscardDeployment();
  const revertMutation = useRevertDeployment();

  const isPending =
    publishMutation.isPending || discardMutation.isPending || revertMutation.isPending;

  const status = statusQuery.data;
  const history = historyQuery.data ?? [];

  const confirmAction = async () => {
    if (!action) return;

    setApiError('');

    const params = {
      organizationId,
      projectId,
      environmentId,
      flagKey,
    };

    try {
      if (action.type === 'publish') {
        const result = await publishMutation.mutateAsync(params);

        if (!result.success) {
          setApiError('Publishing failed. Please try again.');
          return;
        }
      }

      if (action.type === 'discard') {
        const result = await discardMutation.mutateAsync(params);

        if (!result.success) {
          setApiError('Unable to discard changes. No published snapshot may exist.');
          return;
        }
      }

      if (action.type === 'revert') {
        const result = await revertMutation.mutateAsync({
          ...params,
          targetVersion: action.version,
        });

        if (!result.success) {
          setApiError('Unable to revert to the selected version.');
          return;
        }
      }

      setAction(null);
    } catch (error) {
      setApiError(getErrorMessage(error));
    }
  };

  if (statusQuery.isLoading) {
    return (
      <section className="max-w-2xl rounded-xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">Loading deployment status...</p>
      </section>
    );
  }

  if (statusQuery.isError || !status) {
    return (
      <section className="max-w-2xl rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Deployment</h2>
            <p className="mt-1 text-sm text-destructive">Unable to load deployment status.</p>
          </div>

          <button
            type="button"
            onClick={() => void statusQuery.refetch()}
            className="text-sm font-medium text-primary hover:underline"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  const publishedSnapshot = status.publishedSnapshot;
  console.log({
    publishPending: publishMutation.isPending,
    discardPending: discardMutation.isPending,
    revertPending: revertMutation.isPending,
    isPending,
  });
  return (
    <>
      <section className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6">
        <div>
          <h2 className="text-base font-semibold">Deployment</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Deployment actions apply to the entire environment, not only this flag.
          </p>
        </div>

        <div className="rounded-lg bg-muted/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Environment</p>
              <p className="mt-1 text-sm font-medium">{environmentName}</p>
            </div>

            <span
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                !publishedSnapshot
                  ? 'bg-muted text-muted-foreground'
                  : status.hasChanges
                    ? 'bg-amber-500/10 text-amber-600'
                    : 'bg-emerald-500/10 text-emerald-600'
              }`}
            >
              {!publishedSnapshot
                ? 'Not published'
                : status.hasChanges
                  ? 'Draft changes'
                  : 'Published'}
            </span>
          </div>

          <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Published version</p>
              <p className="mt-1 text-sm font-medium tabular-nums">
                {publishedSnapshot ? `v${publishedSnapshot.version}` : 'No published version'}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">Last published</p>
              <p className="mt-1 text-sm font-medium">
                {publishedSnapshot ? formatDate(publishedSnapshot.activatedAt) : 'Never'}
              </p>
            </div>
          </div>
        </div>

        {apiError && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
            <p className="text-sm text-destructive">{apiError}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Can organizationId={organizationId} permission="publish">
            <button
              type="button"
              disabled={!status.hasChanges || isPending}
              onClick={() => {
                setApiError('');
                setAction({ type: 'publish' });
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Publish changes
            </button>
          </Can>

          <Can organizationId={organizationId} permission="flag:edit">
            <button
              type="button"
              disabled={!publishedSnapshot || !status.hasChanges || isPending}
              onClick={() => {
                setApiError('');
                setAction({ type: 'discard' });
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              Discard changes
            </button>
          </Can>
        </div>

        <div className="border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Deployment history</h3>

            <button
              type="button"
              onClick={() => void historyQuery.refetch()}
              disabled={historyQuery.isFetching}
              className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {historyQuery.isLoading ? (
            <p className="mt-4 text-sm text-muted-foreground">Loading deployment history...</p>
          ) : historyQuery.isError ? (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm text-destructive">Unable to load deployment history.</p>
              <button
                type="button"
                onClick={() => void historyQuery.refetch()}
                className="text-sm font-medium text-primary hover:underline"
              >
                Retry
              </button>
            </div>
          ) : history.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No published deployments yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium tabular-nums">Version {item.version}</p>

                      {item.status === 'ACTIVE' && (
                        <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600">
                          Active
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(item.activatedAt ?? item.createdAt)}
                    </p>

                    {item.comment && (
                      <p className="mt-1 text-sm text-muted-foreground">{item.comment}</p>
                    )}
                  </div>

                  {item.status === 'SUPERSEDED' && (
                    <Can organizationId={organizationId} permission="flag:edit">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setApiError('');
                          setAction({
                            type: 'revert',
                            version: item.version,
                          });
                        }}
                        className="text-sm font-medium text-primary hover:underline disabled:opacity-50"
                      >
                        Revert
                      </button>
                    </Can>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <AlertDialog.Root
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setAction(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold text-foreground">
              {action?.type === 'publish'
                ? 'Publish changes?'
                : action?.type === 'discard'
                  ? 'Discard draft changes?'
                  : `Revert to version ${action?.version}?`}
            </AlertDialog.Title>

            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {action?.type === 'publish'
                ? 'The current environment configuration and targeting rules will become the active published version.'
                : action?.type === 'discard'
                  ? 'All unpublished changes in this environment will be replaced with the currently published version.'
                  : 'The entire environment draft will be replaced with the selected historical version. You will still need to publish it to make it active.'}
            </AlertDialog.Description>

            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button
                  type="button"
                  disabled={isPending}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
              </AlertDialog.Cancel>

              <button
                type="button"
                disabled={isPending}
                onClick={() => void confirmAction()}
                className="inline-flex cursor-pointer h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending
                  ? 'Processing...'
                  : action?.type === 'publish'
                    ? 'Publish'
                    : action?.type === 'discard'
                      ? 'Discard changes'
                      : 'Revert'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
