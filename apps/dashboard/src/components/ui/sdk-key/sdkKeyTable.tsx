'use client';

import { useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { Can } from '@/components/ui/auth/can';
import type { SdkKeyResponse } from '@/types/sdk';
import { PAGE_SIZE, Pagination } from '../pagination';

type SdkKeyTableProps = {
  keys: SdkKeyResponse[];
  organizationId: string;
  onRotate: (keyId: string) => void;
  onRevoke: (keyId: string) => void;
};

function getScopeLabel(key: SdkKeyResponse) {
  if (key.environmentId) return 'Environment';
  if (key.projectId) return 'Project';
  return 'Organization';
}

export function SdkKeyTable({ keys, organizationId, onRotate, onRevoke }: SdkKeyTableProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(keys.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedKeys = keys.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">SDK keys</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Credentials used by your applications.
          </p>
        </div>

        <span className="text-xs tabular-nums text-muted-foreground">
          {keys.length} {keys.length === 1 ? 'key' : 'keys'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-190 table-fixed text-left text-sm">
          <colgroup>
            <col className="w-[25%]" />
            <col className="w-[18%]" />
            <col className="w-[12%]" />
            <col className="w-[15%]" />
            <col className="w-[18%]" />
            <col className="w-[12%]" />
          </colgroup>

          <thead>
            <tr className="border-b border-border bg-muted/30 text-xs text-muted-foreground">
              <th className="px-5 py-3 font-medium">Key ID</th>
              <th className="px-4 py-3 font-medium">Scope</th>
              <th className="px-4 py-3 font-medium">Version</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Expiration</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {paginatedKeys.map((key) => (
              <tr key={key.id} className="transition-colors hover:bg-muted/30">
                <td className="px-5 py-3.5">
                  <code className="block truncate text-xs text-foreground">{key.keyId}</code>
                </td>

                <td className="px-4 py-3.5 text-muted-foreground">{getScopeLabel(key)}</td>

                <td className="px-4 py-3.5 font-mono text-xs tabular-nums">v{key.version}</td>

                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-2 text-xs">
                    <span
                      className={`size-1.5 rounded-full ${
                        key.isActive ? 'bg-emerald-500' : 'bg-muted-foreground/50'
                      }`}
                    />
                    <span
                      className={
                        key.isActive
                          ? 'text-emerald-600 dark:text-emerald-500'
                          : 'text-muted-foreground'
                      }
                    >
                      {key.isActive ? 'Active' : 'Revoked'}
                    </span>
                  </span>
                </td>

                <td className="px-4 py-3.5 text-xs text-muted-foreground">
                  {key.expiresAt ? new Date(key.expiresAt).toLocaleDateString() : 'Never'}
                </td>

                <td className="px-5 py-3.5">
                  {key.isActive && (
                    <div className="flex justify-end gap-1">
                      <Can organizationId={organizationId} permission="sdk:rotate">
                        <button
                          type="button"
                          title="Rotate key"
                          aria-label={`Rotate ${key.keyId}`}
                          onClick={() => onRotate(key.keyId)}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <RefreshCw size={15} />
                        </button>
                      </Can>

                      <Can organizationId={organizationId} permission="sdk:revoke">
                        <button
                          type="button"
                          title="Revoke key"
                          aria-label={`Revoke ${key.keyId}`}
                          onClick={() => onRevoke(key.keyId)}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <ShieldCheck size={15} />
                        </button>
                      </Can>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className=" border-border px-5 py-3">
        <Pagination page={currentPage} totalItems={keys.length} onPageChange={setPage} />
      </div>
    </section>
  );
}
