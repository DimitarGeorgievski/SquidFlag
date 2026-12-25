'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { DashboardPageHeader } from '@/components/ui/dashboard/dashboardPageHeader';
import { DashboardEmptyState } from '@/components/ui/dashboard/dashboardEmptyState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { Pagination } from '@/components/ui/pagination';
import { OrganizationList } from '@/components/ui/organization/organizationList';

export default function OrganizationsPage() {
  const { state } = useAuth();
  const [page, setPage] = useState(1);

  if (state.kind === 'loading') {
    return <DashboardLoadingState />;
  }

  if (state.kind === 'error') {
    return <DashboardErrorState />;
  }

  const memberships = state.kind === 'authenticated' ? state.memberships : [];
  const organizations = memberships.map((membership) => ({
    id: membership.organizationId,
    name: membership.organizationName,
    slug: membership.organizationSlug,
    role: membership.role,
  }));
  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(organizations.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrganizations = organizations.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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

      {organizations.length === 0 ? (
        <DashboardEmptyState
          icon={<Plus className="size-5" />}
          title="No organizations yet"
          description="Create an organization to start managing your projects and feature flags."
        />
      ) : (
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">All organizations</h2>
            <p className="text-sm text-muted-foreground">
              {organizations.length} {organizations.length === 1 ? 'organization' : 'organizations'}
            </p>
          </div>

          <div className="space-y-4">
            <OrganizationList organizations={paginatedOrganizations} />

            <Pagination
              page={currentPage}
              totalItems={organizations.length}
              onPageChange={setPage}
            />
          </div>
        </section>
      )}
    </div>
  );
}
