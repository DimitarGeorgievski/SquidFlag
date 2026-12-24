import type { ReactNode } from 'react';

type DashboardStatGridProps = {
  children: ReactNode;
};

export function DashboardStatGrid({ children }: DashboardStatGridProps) {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
  );
}
