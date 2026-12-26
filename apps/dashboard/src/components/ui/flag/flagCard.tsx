import { FeatureFlagResponse, FlagEnvironmentConfigResponse } from "@/types/flag";

type FlagCardProps = {
  flag: FeatureFlagResponse;
  config?: FlagEnvironmentConfigResponse;
};

export function FlagCard({ flag, config }: FlagCardProps) {
  const enabled = config?.enabled ?? false;

  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium">{flag.name}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{flag.key}</p>

        {flag.description && (
          <p className="mt-2 text-sm text-muted-foreground">{flag.description}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 text-sm">
        <span className="text-muted-foreground">{enabled ? 'Enabled' : 'Disabled'}</span>
        <span
          className={`h-2 w-2 rounded-full ${
            enabled ? 'bg-emerald-500' : 'bg-muted-foreground/40'
          }`}
        />
      </div>
    </div>
  );
}
