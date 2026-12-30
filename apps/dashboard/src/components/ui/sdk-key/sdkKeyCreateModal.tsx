'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { getProjects, getEnvironments } from '@/lib/dashboardApi';
import { useCreateSdkKey } from '@/hooks/useSdkKeys';
import type { ProjectResponse } from '@/types/project';
import type { EnvironmentResponse } from '@/types/environment';
import type { CreateSdkKeyResponse } from '@/types/sdk';

type SdkKeyCreateModalProps = {
  organizationId: string;
  onClose: () => void;
  onCreated: (result: CreateSdkKeyResponse) => void;
};

export function SdkKeyCreateModal({ organizationId, onClose, onCreated }: SdkKeyCreateModalProps) {
  const [projectId, setProjectId] = useState('');
  const [environmentId, setEnvironmentId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const createMutation = useCreateSdkKey(organizationId);

  const projectsQuery = useQuery<ProjectResponse[]>({
    queryKey: ['sdk-key-projects', organizationId],
    queryFn: () => getProjects(organizationId),
    enabled: Boolean(organizationId),
  });

  const environmentsQuery = useQuery<EnvironmentResponse[]>({
    queryKey: ['sdk-key-environments', organizationId, projectId],
    queryFn: () => getEnvironments(organizationId, projectId),
    enabled: Boolean(organizationId && projectId),
  });

  const projects = (projectsQuery.data ?? []).filter((project) => !project.archivedAt);
  const environments = (environmentsQuery.data ?? []).filter(
    (environment) => !environment.archivedAt,
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      const result = await createMutation.mutateAsync({
        ...(projectId ? { projectId } : {}),
        ...(environmentId ? { environmentId } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
      });

      onCreated(result);
    } catch {
      return;
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-sdk-key-title"
        className="w-full max-w-lg rounded-xl border border-border bg-background shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 id="create-sdk-key-title" className="text-lg font-semibold">
              Create SDK key
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Generate a key for your application.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="space-y-2">
            <label htmlFor="sdk-project" className="text-sm font-medium">
              Project scope
            </label>
            <select
              id="sdk-project"
              value={projectId}
              onChange={(event) => {
                setProjectId(event.target.value);
                setEnvironmentId('');
              }}
              disabled={projectsQuery.isLoading}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Organization-wide</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            {projectsQuery.isError && (
              <p className="text-sm text-destructive">Unable to load projects.</p>
            )}
          </div>

          {projectId && (
            <div className="space-y-2">
              <label htmlFor="sdk-environment" className="text-sm font-medium">
                Environment scope
              </label>
              <select
                id="sdk-environment"
                value={environmentId}
                onChange={(event) => setEnvironmentId(event.target.value)}
                disabled={environmentsQuery.isLoading}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">All environments in project</option>
                {environments.map((environment) => (
                  <option key={environment.id} value={environment.id}>
                    {environment.name}
                  </option>
                ))}
              </select>
              {environmentsQuery.isError && (
                <p className="text-sm text-destructive">Unable to load environments.</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="sdk-expires" className="text-sm font-medium">
              Expiration date
            </label>
            <input
              id="sdk-expires"
              type="date"
              value={expiresAt}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setExpiresAt(event.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for a key that does not expire.
            </p>
          </div>

          {createMutation.isError && (
            <p className="text-sm text-destructive">
              {createMutation.error.message || 'Unable to create SDK key.'}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || projectsQuery.isError}
              className="h-9 rounded-md cursor-pointer bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createMutation.isPending ? 'Creating...' : 'Create key'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
