import Link from 'next/link';
import { ArrowUpRight, Layers } from 'lucide-react';
import type { EnvironmentResponse } from '@/types/environment';
import { Button } from '@/components/ui/button';

type EnvironmentCardProps = {
  environment: EnvironmentResponse;
  projectName: string;
  organizationName: string;
};

export function EnvironmentCard({
  environment,
  projectName,
  organizationName,
}: EnvironmentCardProps) {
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

      <Button variant="outline" size="icon-sm" className="active:scale-[0.97]" asChild>
        <Link
          href={`/projects/${environment.projectId}?environmentId=${environment.id}`}
          aria-label={`Open ${projectName}`}
        >
          <ArrowUpRight />
        </Link>
      </Button>
    </div>
  );
}
