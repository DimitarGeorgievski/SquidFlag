import type { ReactNode } from 'react';

type DashboardActivityItemProps = {
  icon: ReactNode;
  title: string;
  description: string;
  timestamp: string;
  action?: ReactNode;
};

export function DashboardActivityItem({
  icon,
  title,
  description,
  timestamp,
  action,
}: DashboardActivityItemProps) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <span className="shrink-0 text-xs text-muted-foreground">{timestamp}</span>
        </div>

        <p className="mt-1 text-sm text-muted-foreground">{description}</p>

        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
