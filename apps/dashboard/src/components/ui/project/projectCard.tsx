import { FolderKanban } from 'lucide-react';

import type { ProjectResponse } from '@/types/project';

type ProjectCardProps = {
  project: ProjectResponse;
};

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <FolderKanban className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{project.name}</p>
        <p className="truncate text-xs text-muted-foreground">{project.slug}</p>
      </div>
    </div>
  );
}
