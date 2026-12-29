import { DashboardLoadingState } from '@/components/ui/dashboard/dashboardLoadingState';
import { DashboardErrorState } from '@/components/ui/dashboard/dashboardErrorState';
import { FlagSearch } from './flagSearch';
import { FlagList } from './flagList';
import { FlagEmptyState } from './flagEmptyState';
import { FeatureFlagResponse, FlagEnvironmentConfigResponse } from '@/types/flag';
import { Can } from '../auth/can';

type ProjectFlagsSectionProps = {
  organizationId: string;
  environmentName: string;
  flags: FeatureFlagResponse[];
  configs: FlagEnvironmentConfigResponse[];
  search: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
  isError: boolean;
  createHref: string;
  environmentId: string;
};

export function ProjectFlagsSection({
  organizationId,
  environmentId,
  environmentName,
  flags,
  configs,
  search,
  onSearchChange,
  isLoading,
  isError,
  createHref,
}: ProjectFlagsSectionProps) {
  const filteredFlags = flags.filter((flag) =>
    flag.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Feature flags</h2>
          <p className="mt-1 text-sm text-muted-foreground">Flags in {environmentName}.</p>
        </div>

        <FlagSearch value={search} onChange={onSearchChange} />
      </div>

      {isLoading ? (
        <DashboardLoadingState />
      ) : isError ? (
        <DashboardErrorState />
      ) : filteredFlags.length === 0 ? (
        <Can organizationId={organizationId} permission="flag:create">
          <FlagEmptyState searching={Boolean(search.trim())} createHref={createHref} />
        </Can>
      ) : (
        <FlagList flags={filteredFlags} environmentId={environmentId} configs={configs} />
      )}
    </section>
  );
}
