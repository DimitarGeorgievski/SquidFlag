import type { FeatureFlagResponse } from '@/types/flag';
import { GlobalFlagCard } from './globalFlagCard';

export type GlobalFlagItem = {
  flag: FeatureFlagResponse;
  projectName: string;
  environments: {
    id: string;
    name: string;
    enabled: boolean | null;
  }[];
};

type GlobalFlagListProps = {
  items: GlobalFlagItem[];
};

export function GlobalFlagList({ items }: GlobalFlagListProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="hidden border-b border-border bg-muted/40 px-5 py-3 lg:grid lg:grid-cols-[1.1fr_1fr_1.5fr_1fr_2fr] lg:gap-4">
        <p className="text-sm font-semibold">Name</p>
        <p className="text-sm font-semibold">Key</p>
        <p className="text-sm font-semibold">Description</p>
        <p className="text-sm font-semibold">Project</p>
        <p className="text-sm font-semibold">Environments</p>
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => (
          <GlobalFlagCard key={item.flag.id} item={item} />
        ))}
      </div>
    </div>
  );
}
