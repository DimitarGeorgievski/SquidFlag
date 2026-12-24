import type { ReactNode } from 'react';
import Link from 'next/link';

type DashboardQuickActionProps = {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
};

export function DashboardQuickAction({
  title,
  description,
  icon,
  href,
}: DashboardQuickActionProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/50"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:text-foreground">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
    </Link>
  );
}
