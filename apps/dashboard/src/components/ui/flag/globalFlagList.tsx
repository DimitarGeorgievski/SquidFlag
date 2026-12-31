import type { AxiosError } from 'axios';
import type { GlobalFlagItem } from '@/types/flag';
import { GlobalFlagCard } from './globalFlagCard';

type ApiError = {
  message?: string | string[];
};

type GlobalFlagListProps = {
  items: GlobalFlagItem[];
  showRestore?: boolean;
  restoringFlagKey?: string | null;
  restoreErrorFlagKey?: string | null;
  restoreError?: AxiosError<ApiError> | null;
  onRestore?: (item: GlobalFlagItem) => void;
  onRestoreDialogOpen?: () => void;
};

export function GlobalFlagList({
  items,
  showRestore = false,
  restoringFlagKey = null,
  restoreErrorFlagKey = null,
  restoreError = null,
  onRestoreDialogOpen,
  onRestore,
}: GlobalFlagListProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div
        className={`hidden border-b border-border bg-muted/40 px-5 py-3 lg:grid lg:gap-4 ${
          showRestore
            ? 'lg:grid-cols-[1.1fr_1fr_1.5fr_1fr_2fr_auto]'
            : 'lg:grid-cols-[1.1fr_1fr_1.5fr_1fr_2fr]'
        }`}
      >
        <p className="text-sm font-semibold">Name</p>
        <p className="text-sm font-semibold">Key</p>
        <p className="text-sm font-semibold">Description</p>
        <p className="text-sm font-semibold">Project</p>
        <p className="text-sm font-semibold">Environments</p>
        {showRestore && <p className="text-sm font-semibold">Actions</p>}
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => (
          <GlobalFlagCard
            key={item.flag.id}
            item={item}
            showRestore={showRestore}
            onRestoreDialogOpen={onRestoreDialogOpen}
            isRestoring={restoringFlagKey === item.flag.key}
            restoreError={restoreErrorFlagKey === item.flag.key ? restoreError : null}
            onRestore={onRestore}
          />
        ))}
      </div>
    </div>
  );
}
