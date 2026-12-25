import { Building2 } from 'lucide-react';

type OrganizationCardProps = {
  name: string;
  slug: string;
  role: string;
};

export function OrganizationCard({ name, slug, role }: OrganizationCardProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted/40">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Building2 className="size-5" />
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{name}</h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">{slug}</p>
        </div>
      </div>

      <span className="ml-4 shrink-0 text-sm text-muted-foreground">{role}</span>
    </div>
  );
}
