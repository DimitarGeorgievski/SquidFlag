'use client';

import { useState } from 'react';
import { Activity, FileText, History } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAuditLogs } from '@/hooks/useDashboard';
import { DashboardActivityItem } from '@/components/ui/dashboard/dashboardActivityItem';
import { PAGE_SIZE, Pagination } from '@/components/ui/pagination';

function formatAction(action: string) {
  return action
    .split('.')
    .map((part) => part.replace(/[-_]/g, ' '))
    .join(' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTimestamp(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

export default function ActivityPage() {
  const { state } = useAuth();
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('');
  const [page, setPage] = useState(1);

  const organizations = state.kind === 'authenticated' ? state.memberships : [];

  const organizationId = organizations.some(
    (membership) => membership.organizationId === selectedOrganizationId,
  )
    ? selectedOrganizationId
    : (organizations[0]?.organizationId ?? '');

  const auditQuery = useAuditLogs(organizationId, page, PAGE_SIZE);
  const auditLogs = auditQuery.data?.items ?? [];
  const pagination = auditQuery.data?.pagination;

  if (state.kind === 'loading') {
    return <div className="p-6 text-sm text-muted-foreground">Loading activity...</div>;
  }

  if (state.kind === 'error') {
    return <div className="p-6 text-sm text-destructive">Failed to load your account.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Activity</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review recent activity across your organization.
          </p>
        </div>

        {organizations.length > 1 && (
          <select
            value={organizationId}
            onChange={(event) => {
              setSelectedOrganizationId(event.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            {organizations.map((organization) => (
              <option key={organization.organizationId} value={organization.organizationId}>
                {organization.organizationName}
              </option>
            ))}
          </select>
        )}
      </div>

      {!organizationId ? (
        <div className="rounded-lg border border-border p-10 text-center">
          <Activity className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">No organizations found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Join or create an organization to view its activity.
          </p>
        </div>
      ) : auditQuery.isPending ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading activity...</div>
      ) : auditQuery.isError ? (
        <div className="rounded-lg border border-border p-8 text-center">
          <p className="text-sm text-destructive">Failed to load activity.</p>
          <button
            type="button"
            onClick={() => auditQuery.refetch()}
            className="mt-3 cursor-pointer text-sm font-medium text-foreground underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : auditLogs.length === 0 ? (
        <div className="rounded-lg border border-border p-10 text-center">
          <History className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">No activity yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Actions performed in this organization will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border px-5">
          <div className="divide-y divide-border">
            {auditLogs.map((item) => (
              <DashboardActivityItem
                key={item.id}
                icon={<FileText className="size-4" />}
                title={`${item.actorLabel} ${formatAction(item.action)}`}
                description={item.targetType}
                timestamp={formatTimestamp(item.createdAt)}
              />
            ))}
          </div>

          {pagination && (
            <div className="py-4">
              <Pagination page={page} totalItems={pagination.total} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
