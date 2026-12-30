import Link from 'next/link';
import { GlobalFlagItem } from '@/types/flag';

type GlobalFlagCardProps = {
  item: GlobalFlagItem;
};

export function GlobalFlagCard({ item }: GlobalFlagCardProps) {
  const firstEnvironment = item.environments[0];

  const href = firstEnvironment
    ? `/flags/${encodeURIComponent(item.flag.key)}?organizationId=${item.flag.organizationId}&projectId=${item.flag.projectId}&environmentId=${firstEnvironment.id}`
    : undefined;

  return (
    <div className="relative grid gap-4 px-5 py-4 transition-colors hover:bg-muted/30 lg:grid-cols-[1.1fr_1fr_1.5fr_1fr_2fr] lg:items-center">
      {href && (
        <Link
          href={href}
          aria-label={`Open ${item.flag.name}`}
          className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        />
      )}

      <div className="pointer-events-none min-w-0">
        <p className="text-base font-medium">{item.flag.name}</p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="break-all font-mono text-sm">{item.flag.key}</p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="line-clamp-2 wrap-break-word text-base text-muted-foreground">
          {item.flag.description
            ? item.flag.description.length > 120
              ? `${item.flag.description.slice(0, 120).trimEnd()}...`
              : item.flag.description
            : 'No description'}
        </p>
      </div>

      <div className="pointer-events-none min-w-0">
        <p className="text-base">{item.projectName}</p>
      </div>

      <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-3">
        {item.environments.map((environment) => {
          const status =
            environment.enabled === null
              ? 'Not configured'
              : environment.enabled
                ? 'Enabled'
                : 'Disabled';

          const statusColor =
            environment.enabled === null
              ? 'bg-muted-foreground/30'
              : environment.enabled
                ? 'bg-emerald-500'
                : 'bg-muted-foreground/40';

          return (
            <Link
              key={environment.id}
              href={`/flags/${encodeURIComponent(item.flag.key)}?organizationId=${item.flag.organizationId}&projectId=${item.flag.projectId}&environmentId=${environment.id}`}
              className="min-w-24 space-y-1 rounded-md transition-colors hover:bg-muted/50"
            >
              <p className="text-sm font-medium text-muted-foreground">{environment.name}</p>

              <div className="flex items-center gap-2">
                <span className={`size-2 shrink-0 rounded-full ${statusColor}`} />
                <span className="text-sm">{status}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
