import Link from 'next/link';
import { FeatureFlagResponse, FlagEnvironmentConfigResponse } from '@/types/flag';

type FlagCardProps = {
  flag: FeatureFlagResponse;
  config?: FlagEnvironmentConfigResponse;
  environmentId: string;
};

export function FlagCard({ flag, config, environmentId }: FlagCardProps) {
  const enabled = config?.enabled ?? false;

  return (
    <Link
      href={`/flags/${encodeURIComponent(flag.key)}?organizationId=${flag.organizationId}&projectId=${flag.projectId}&environmentId=${environmentId}`}
      className="grid gap-3 px-5 py-4 transition-colors hover:bg-muted/40 lg:grid-cols-[1.1fr_1fr_2fr_0.8fr] lg:items-center lg:gap-4"
    >
      <div className="min-w-0">
        <p className="text-base font-medium">{flag.name}</p>
      </div>

      <div className="min-w-0">
        <p className="break-all font-mono text-sm">{flag.key}</p>
      </div>

      <div className="min-w-0">
        <p className="line-clamp-2 wrap-break-word text-sm text-muted-foreground">
          {flag.description
            ? flag.description.length > 100
              ? `${flag.description.slice(0, 100).trimEnd()}...`
              : flag.description
            : 'No description'}
        </p>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <span
          className={`size-2 shrink-0 rounded-full ${
            enabled ? 'bg-emerald-500' : 'bg-muted-foreground/40'
          }`}
        />
        <span className="text-muted-foreground">{enabled ? 'Enabled' : 'Disabled'}</span>
      </div>
    </Link>
  );
}
