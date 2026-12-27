'use client';

import { Layers, RotateCcw } from 'lucide-react';
import { Can } from '@/components/ui/auth/can';
import { ArchivedEnvironment } from '@/types/environment';

type ArchivedEnvironmentCardProps = {
  environment: ArchivedEnvironment;
  isRestoring: boolean;
  onRestore: (organizationId: string, projectId: string, environmentId: string) => void;
};

export function ArchivedEnvironmentCard({
  environment,
  isRestoring,
  onRestore,
}: ArchivedEnvironmentCardProps) {
  const parentIsArchived =
    environment.project.archivedAt !== null || environment.project.organization.archivedAt !== null;

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Layers className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{environment.name}</p>
        <p className="truncate text-xs text-muted-foreground">{environment.key}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {environment.project.name} · {environment.project.organization.name}
        </p>
        <p className="text-xs text-muted-foreground">
          Archived {new Date(environment.archivedAt).toLocaleDateString()}
        </p>
      </div>

      <Can organizationId={environment.organizationId} permission="environment:restore">
        <button
          type="button"
          onClick={() =>
            onRestore(environment.organizationId, environment.projectId, environment.id)
          }
          disabled={isRestoring || parentIsArchived}
          title={parentIsArchived ? 'Restore the parent project and organization first' : undefined}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="size-3.5" />
          Restore
        </button>
      </Can>
    </div>
  );
}
