import { AlertCircle } from 'lucide-react';

type DashboardErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

export function DashboardErrorState({
  title = 'Something went wrong',
  description = 'We could not load your dashboard data. Please try again.',
  onRetry,
}: DashboardErrorStateProps) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-10 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <AlertCircle className="size-5" />
      </div>

      <h3 className="text-sm font-semibold text-foreground">{title}</h3>

      <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Try again
        </button>
      )}
    </div>
  );
}
