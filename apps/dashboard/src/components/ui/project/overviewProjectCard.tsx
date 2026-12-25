import Link from 'next/link';
import { ArrowUpRight, FolderKanban } from 'lucide-react';

import type { ProjectResponse } from '@/types/project';

type OverviewProjectCardProps = {
  project: ProjectResponse;
};

export function OverviewProjectCard({ project }: OverviewProjectCardProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <FolderKanban className="size-4 text-muted-foreground" />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{project.name}</p>
          <p className="truncate text-xs text-muted-foreground">{project.slug}</p>
        </div>
      </div>

      <Link
        href={`/projects/${project.id}`}
        aria-label={`Open ${project.name}`}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-all duration-150 ease-out hover:bg-muted active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <ArrowUpRight className="size-4" />
      </Link>
    </div>
  );
}
