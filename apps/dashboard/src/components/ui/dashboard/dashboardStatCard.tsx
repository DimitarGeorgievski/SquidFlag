import type { ReactNode } from 'react';

type DashboardStatCardProps = {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: ReactNode;
};

export function DashboardStatCard({
  title,
  value,
  description,
  icon,
  trend,
}: DashboardStatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>

      <div className="mt-3">
        <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>

        {(description || trend) && (
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            {trend}
            {description && <span>{description}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
