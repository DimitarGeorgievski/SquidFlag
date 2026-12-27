'use client';

import { FolderKanban, RotateCcw } from 'lucide-react';
import { Can } from '@/components/ui/auth/can';
import { ArchivedProject } from '@/types/project';

type ArchivedProjectCardProps = {
  project: ArchivedProject;
  isRestoring: boolean;
  onRestore: (organizationId: string, projectId: string) => void;
};

export function ArchivedProjectCard({ project, isRestoring, onRestore }: ArchivedProjectCardProps) {
  const organizationIsArchived = project.organization.archivedAt !== null;

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <FolderKanban className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{project.name}</p>
        <p className="truncate text-xs text-muted-foreground">{project.slug}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{project.organization.name}</p>
        <p className="text-xs text-muted-foreground">
          Archived {new Date(project.archivedAt).toLocaleDateString()}
        </p>
      </div>

      <Can organizationId={project.organizationId} permission="project:restore">
        <button
          type="button"
          onClick={() => onRestore(project.organizationId, project.id)}
          disabled={isRestoring || organizationIsArchived}
          title={
            organizationIsArchived
              ? 'Restore the organization before restoring this project'
              : undefined
          }
          className="inline-flex cursor-pointer h-8 shrink-0 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="size-3.5" />
          Restore
        </button>
      </Can>
    </div>
  );
}
