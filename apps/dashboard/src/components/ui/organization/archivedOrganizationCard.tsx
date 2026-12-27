'use client';

import { Building2, RotateCcw } from 'lucide-react';
import type { ArchivedOrganization } from '@/lib/dashboardApi';

type ArchivedOrganizationCardProps = {
  organization: ArchivedOrganization;
  isRestoring: boolean;
  onRestore: (organizationId: string) => void;
};

export function ArchivedOrganizationCard({
  organization,
  isRestoring,
  onRestore,
}: ArchivedOrganizationCardProps) {
  const isOwner = organization.memberships.some((membership) => membership.role === 'OWNER');

  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted/40">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Building2 className="size-5" />
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{organization.name}</h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">{organization.slug}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Archived {new Date(organization.archivedAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {isOwner && (
        <button
          type="button"
          onClick={() => onRestore(organization.id)}
          disabled={isRestoring}
          className="ml-3 inline-flex cursor-pointer h-9 shrink-0 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="size-4" />
          {isRestoring ? 'Restoring...' : 'Restore'}
        </button>
      )}
    </div>
  );
}
