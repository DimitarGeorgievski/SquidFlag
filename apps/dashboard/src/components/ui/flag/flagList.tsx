import { FeatureFlagResponse, FlagEnvironmentConfigResponse } from '@/types/flag';
import { FlagCard } from './flagCard';

type FlagListProps = {
  flags: FeatureFlagResponse[];
  configs: FlagEnvironmentConfigResponse[];
  environmentId: string;
};

export function FlagList({ flags, configs, environmentId }: FlagListProps) {
  const configByFlagId = new Map(configs.map((config) => [config.flagId, config]));

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="hidden grid-cols-[1.1fr_1fr_2fr_0.8fr] gap-4 border-b border-border bg-muted/40 px-5 py-3 lg:grid">
        <p className="text-sm font-semibold">Name</p>
        <p className="text-sm font-semibold">Key</p>
        <p className="text-sm font-semibold">Description</p>
        <p className="text-sm font-semibold">Status</p>
      </div>

      <div className="divide-y divide-border">
        {flags.map((flag) => (
          <FlagCard
            key={flag.id}
            flag={flag}
            environmentId={environmentId}
            config={configByFlagId.get(flag.id)}
          />
        ))}
      </div>
    </div>
  );
}
