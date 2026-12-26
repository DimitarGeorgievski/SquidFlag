import Link from 'next/link';
import { Flag, Plus } from 'lucide-react';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';

type FlagEmptyStateProps = {
  searching: boolean;
  createHref: string;
};

export function FlagEmptyState({ searching, createHref }: FlagEmptyStateProps) {
  return (
    <DashboardEmptyState
      icon={<Flag />}
      title={searching ? 'No matching flags' : 'No feature flags yet'}
      description={searching ? 'Try another search term.' : 'Create a feature flag to get started.'}
      action={
        !searching ? (
          <Link
            href={createHref}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-transform hover:bg-primary/90 active:scale-[0.97]"
          >
            <Plus size={16} />
            Create feature flag
          </Link>
        ) : undefined
      }
    />
  );
}
