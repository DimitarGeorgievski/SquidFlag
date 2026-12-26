import { FeatureFlagResponse, FlagEnvironmentConfigResponse } from '@/types/flag';
import { FlagCard } from './flagCard';

type FlagListProps = {
  flags: FeatureFlagResponse[];
  configs: FlagEnvironmentConfigResponse[];
};

export function FlagList({ flags, configs }: FlagListProps) {
  const configByFlagId = new Map(configs.map((config) => [config.flagId, config]));

  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {flags.map((flag) => (
        <FlagCard key={flag.id} flag={flag} config={configByFlagId.get(flag.id)} />
      ))}
    </div>
  );
}
