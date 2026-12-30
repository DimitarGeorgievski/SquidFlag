'use client';

import { useState } from 'react';
import { useForm, useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Copy, KeyRound, Plus, X } from 'lucide-react';
import { Can } from '@/components/ui/auth/can';
import { useAuth } from '@/contexts/AuthContext';
import { getEnvironments, getProjects } from '@/lib/dashboardApi';
import { useCreateSdkKey, useRevokeSdkKey, useRotateSdkKey, useSdkKeys } from '@/hooks/useSdkKeys';
import { SdkKeyTable } from '@/components/ui/sdk-key/sdkKeyTable';

type RevealedSecret = {
  keyId: string;
  secret: string;
  version: number;
};

type PendingAction = {
  type: 'rotate' | 'revoke';
  keyId: string;
};

function getSdkKeyErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) {
    return fallback;
  }

  const status = error.response?.status;

  switch (status) {
    case 400:
      return 'Please check your input and try again.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return "You don't have permission to perform this action.";
    case 404:
      return 'The requested SDK key or organization could not be found.';
    case 409:
      return 'This SDK key has changed since it was loaded. Please refresh and try again.';
    default:
      if (status && status >= 500) {
        return 'Something went wrong on our side. Please try again later.';
      }

      return fallback;
  }
}

export default function SdkKeysPage() {
  const { state } = useAuth();

  const memberships = state.kind === 'authenticated' ? state.memberships : [];

  const [selectedOrganizationId, setSelectedOrganizationId] = useState('');
  const organizationId = selectedOrganizationId || memberships[0]?.organizationId || '';

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<RevealedSecret | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [copied, setCopied] = useState(false);

  const sdkKeysQuery = useSdkKeys(organizationId);
  const createMutation = useCreateSdkKey(organizationId);
  const rotateMutation = useRotateSdkKey(organizationId);
  const revokeMutation = useRevokeSdkKey(organizationId);

  const projectsQuery = useQuery({
    queryKey: ['projects', organizationId],
    queryFn: () => getProjects(organizationId),
    enabled: Boolean(organizationId),
  });

  const form = useForm({
    defaultValues: {
      projectId: '',
      environmentId: '',
      expiresAt: '',
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await createMutation.mutateAsync({
          ...(value.projectId ? { projectId: value.projectId } : {}),
          ...(value.environmentId ? { environmentId: value.environmentId } : {}),
          ...(value.expiresAt ? { expiresAt: new Date(value.expiresAt).toISOString() } : {}),
        });

        setRevealedSecret({
          keyId: result.keyId,
          secret: result.secret,
          version: result.version,
        });

        setShowCreateForm(false);
        form.reset();
      } catch {
        return;
      }
    },
  });

  const projectId = useStore(form.store, (formState) => formState.values.projectId);

  const environmentsQuery = useQuery({
    queryKey: ['environments', organizationId, projectId],
    queryFn: () => getEnvironments(organizationId, projectId),
    enabled: Boolean(organizationId && projectId),
  });

  const keys = sdkKeysQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const environments = environmentsQuery.data ?? [];

  const handleConfirmAction = async () => {
    if (!pendingAction) return;

    try {
      if (pendingAction.type === 'rotate') {
        const result = await rotateMutation.mutateAsync(pendingAction.keyId);

        setRevealedSecret({
          keyId: result.newKeyId,
          secret: result.newSecret,
          version: result.newVersion,
        });
      } else {
        await revokeMutation.mutateAsync(pendingAction.keyId);
      }

      setPendingAction(null);
    } catch {
      return;
    }
  };

  const handleCopySecret = async () => {
    if (!revealedSecret) return;

    try {
      await navigator.clipboard.writeText(revealedSecret.secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (state.kind === 'loading') {
    return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;
  }

  if (memberships.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-xl font-semibold">SDK Keys</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You need to belong to an organization to manage SDK keys.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">SDK Keys</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the keys used by your applications to evaluate feature flags.
          </p>
        </div>

        <Can organizationId={organizationId} permission="sdk:create">
          <button
            type="button"
            onClick={() => setShowCreateForm((current) => !current)}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            {showCreateForm ? <X size={16} /> : <Plus size={16} />}
            {showCreateForm ? 'Cancel' : 'Create SDK key'}
          </button>
        </Can>
      </div>

      <div className="max-w-sm space-y-2">
        <label htmlFor="sdk-organization" className="text-sm font-medium">
          Organization
        </label>
        <select
          id="sdk-organization"
          value={organizationId}
          onChange={(event) => {
            setSelectedOrganizationId(event.target.value);
            form.reset();
            setRevealedSecret(null);
            setPendingAction(null);
          }}
          className="h-10 w-full cursor-pointer rounded-md border border-input bg-background px-3 text-sm"
        >
          {memberships.map((membership) => (
            <option key={membership.organizationId} value={membership.organizationId}>
              {membership.organizationName}
            </option>
          ))}
        </select>
      </div>

      {showCreateForm && (
        <section className="rounded-lg border bg-card p-5">
          <h2 className="font-semibold">Create SDK key</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose the scope for this key. Leave the project empty for an organization-wide key.
          </p>

          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="sdk-project" className="text-sm font-medium">
                  Project
                </label>

                <form.Field name="projectId">
                  {(field) => (
                    <select
                      id="sdk-project"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        field.handleChange(event.target.value);
                        form.setFieldValue('environmentId', '');
                      }}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Organization-wide</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  )}
                </form.Field>
              </div>

              <div className="space-y-2">
                <label htmlFor="sdk-environment" className="text-sm font-medium">
                  Environment
                </label>

                <form.Field name="environmentId">
                  {(field) => (
                    <select
                      id="sdk-environment"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      disabled={!projectId || environmentsQuery.isLoading}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                    >
                      <option value="">All environments</option>
                      {environments.map((environment) => (
                        <option key={environment.id} value={environment.id}>
                          {environment.name}
                        </option>
                      ))}
                    </select>
                  )}
                </form.Field>
              </div>
            </div>

            <div className="max-w-sm space-y-2">
              <label htmlFor="sdk-expiration" className="text-sm font-medium">
                Expiration (optional)
              </label>

              <form.Field name="expiresAt">
                {(field) => (
                  <input
                    id="sdk-expiration"
                    name={field.name}
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  />
                )}
              </form.Field>
            </div>

            {createMutation.isError && (
              <p className="text-sm text-destructive">
                {getSdkKeyErrorMessage(
                  createMutation.error,
                  'Unable to create SDK key. Please try again.',
                )}
              </p>
            )}

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              <Plus size={16} />
              {createMutation.isPending ? 'Creating...' : 'Create key'}
            </button>
          </form>
        </section>
      )}

      {revealedSecret && (
        <section className="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold">Your SDK secret</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Copy this secret now. It will not be shown again.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setRevealedSecret(null);
                setCopied(false);
              }}
              className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
              aria-label="Close secret"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <code className="min-w-0 flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {revealedSecret.secret}
            </code>

            <button
              type="button"
              onClick={() => void handleCopySecret()}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 text-sm hover:bg-muted"
            >
              <Copy size={15} />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            Key ID: {revealedSecret.keyId} · Version {revealedSecret.version}
          </p>
        </section>
      )}

      {pendingAction && (
        <section className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            {pendingAction.type === 'rotate'
              ? 'Rotate this key? The current key will be replaced.'
              : 'Revoke this key? Applications using it will no longer be able to authenticate.'}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="h-9 cursor-pointer rounded-md border px-3 text-sm hover:bg-muted"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void handleConfirmAction()}
              disabled={rotateMutation.isPending || revokeMutation.isPending}
              className="h-9 cursor-pointer rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground disabled:opacity-50"
            >
              {rotateMutation.isPending || revokeMutation.isPending ? 'Processing...' : 'Confirm'}
            </button>
          </div>
        </section>
      )}

      {sdkKeysQuery.isLoading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading SDK keys...</div>
      ) : sdkKeysQuery.isError ? (
        <div className="rounded-lg border p-6 text-sm text-destructive">
          {getSdkKeyErrorMessage(sdkKeysQuery.error, 'Unable to load SDK keys. Please try again.')}
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-16 text-center">
          <KeyRound size={28} className="text-muted-foreground" />
          <h2 className="mt-4 font-semibold">No SDK keys yet</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Create an SDK key to let your application securely evaluate feature flags.
          </p>
        </div>
      ) : (
        <SdkKeyTable
          keys={keys}
          organizationId={organizationId}
          onRotate={(keyId) => setPendingAction({ type: 'rotate', keyId })}
          onRevoke={(keyId) => setPendingAction({ type: 'revoke', keyId })}
        />
      )}

      {(rotateMutation.isError || revokeMutation.isError) && (
        <p className="text-sm text-destructive">
          {getSdkKeyErrorMessage(
            rotateMutation.error || revokeMutation.error,
            'Unable to complete the requested action. Please try again.',
          )}
        </p>
      )}
    </div>
  );
}
