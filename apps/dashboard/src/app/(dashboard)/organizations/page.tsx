'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Plus } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { Pagination } from '@/components/ui/pagination';
import { OrganizationList } from '@/components/ui/organization/organizationList';
import { ArchivedOrganizationCard } from '@/components/ui/organization/archivedOrganizationCard';
import { getArchivedOrganizations, restoreOrganization } from '@/lib/dashboardApi';

type Tab = 'active' | 'archived';

const PAGE_SIZE = 10;

export default function OrganizationsPage() {
  const { state } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<Tab>('active');
  const [page, setPage] = useState(1);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const archivedQuery = useQuery({
    queryKey: ['organizations', 'archived'],
    queryFn: getArchivedOrganizations,
  });

  const restoreMutation = useMutation({
    mutationFn: restoreOrganization,
    onSuccess: async () => {
      setRestoreError(null);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizations', 'archived'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: () => {
      setRestoreError('Could not restore organization. Please try again.');
    },
  });

  if (state.kind === 'loading') {
    return <DashboardLoadingState />;
  }

  if (state.kind === 'error') {
    return <DashboardErrorState />;
  }

  const memberships = state.kind === 'authenticated' ? state.memberships : [];

  const activeOrganizations = memberships.map((membership) => ({
    id: membership.organizationId,
    name: membership.organizationName,
    slug: membership.organizationSlug,
    role: membership.role,
  }));

  const archivedOrganizations = archivedQuery.data ?? [];

  const activeTotalPages = Math.max(1, Math.ceil(activeOrganizations.length / PAGE_SIZE));

  const archivedTotalPages = Math.max(1, Math.ceil(archivedOrganizations.length / PAGE_SIZE));

  const currentPage = Math.min(page, tab === 'active' ? activeTotalPages : archivedTotalPages);

  const paginatedActiveOrganizations = activeOrganizations.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const paginatedArchivedOrganizations = archivedOrganizations.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changeTab = (nextTab: Tab) => {
    setTab(nextTab);
    setPage(1);
    setRestoreError(null);
  };

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        title="Organizations"
        description="Manage the organizations you belong to."
        actions={
          <Link
            href="/create-organization"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Create organization
          </Link>
        }
      />

      <div className="relative flex items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => changeTab('active')}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Active
          <span className="ml-2 text-xs text-muted-foreground">{activeOrganizations.length}</span>
        </button>

        <button
          type="button"
          onClick={() => changeTab('archived')}
          className="cursor-pointer border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-foreground"
        >
          Archived
          {archivedQuery.data && (
            <span className="ml-2 text-xs text-muted-foreground">
              {archivedOrganizations.length}
            </span>
          )}
        </button>

        <span
          className={`absolute bottom-0 h-0.5 bg-black transition-all duration-300 ease-in-out ${
            tab === 'active' ? 'left-0 w-22' : 'left-23 w-25'
          }`}
        />
      </div>

      {tab === 'active' ? (
        activeOrganizations.length === 0 ? (
          <DashboardEmptyState
            icon={<Plus className="size-5" />}
            title="No organizations yet"
            description="Create an organization to start managing your projects and feature flags."
          />
        ) : (
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">Active organizations</h2>
              <p className="text-sm text-muted-foreground">
                {activeOrganizations.length}{' '}
                {activeOrganizations.length === 1 ? 'organization' : 'organizations'}
              </p>
            </div>

            <div className="space-y-4">
              <OrganizationList organizations={paginatedActiveOrganizations} />

              <Pagination
                page={currentPage}
                totalItems={activeOrganizations.length}
                onPageChange={setPage}
              />
            </div>
          </section>
        )
      ) : archivedQuery.isPending ? (
        <DashboardLoadingState />
      ) : archivedQuery.isError ? (
        <DashboardErrorState />
      ) : archivedOrganizations.length === 0 ? (
        <DashboardEmptyState
          icon={<Archive className="size-5" />}
          title="No archived organizations"
          description="Organizations you archive will appear here."
        />
      ) : (
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Archived organizations</h2>
            <p className="text-sm text-muted-foreground">
              {archivedOrganizations.length}{' '}
              {archivedOrganizations.length === 1 ? 'organization' : 'organizations'}
            </p>
          </div>

          {restoreError && (
            <p className="text-sm text-destructive" role="alert">
              {restoreError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedArchivedOrganizations.map((organization) => (
              <ArchivedOrganizationCard
                key={organization.id}
                organization={organization}
                isRestoring={
                  restoreMutation.isPending && restoreMutation.variables === organization.id
                }
                onRestore={(organizationId) => restoreMutation.mutate(organizationId)}
              />
            ))}
          </div>

          <Pagination
            page={currentPage}
            totalItems={archivedOrganizations.length}
            onPageChange={setPage}
          />
        </section>
      )}
    </div>
  );
}
