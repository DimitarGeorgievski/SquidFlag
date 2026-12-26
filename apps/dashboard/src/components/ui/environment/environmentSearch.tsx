import { Search } from 'lucide-react';

type EnvironmentSearchProps = {
  value: string;
  onChange: (value: string) => void;
};

export function EnvironmentSearch({ value, onChange }: EnvironmentSearchProps) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search
        size={16}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search environments..."
        className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
      />
    </div>
  );
}
