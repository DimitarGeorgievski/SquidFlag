'use client';

import { useTheme } from 'next-themes';
import { ChevronRight, Menu, Moon, Sun } from 'lucide-react';

type HeaderProps = {
  breadcrumbs: string[];
  showThemeToggle?: boolean;
  onMenuClick?: () => void;
};

export function Header({ breadcrumbs, showThemeToggle = true, onMenuClick }: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/70 bg-background px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
        )}

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;

            return (
              <div key={`${crumb}-${index}`} className="flex min-w-0 items-center gap-2">
                {index > 0 && (
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                )}

                <span
                  className={
                    isLast
                      ? 'truncate text-sm font-medium text-foreground'
                      : 'truncate text-sm text-muted-foreground'
                  }
                  aria-current={isLast ? 'page' : undefined}
                >
                  {crumb}
                </span>
              </div>
            );
          })}
        </nav>
      </div>

      {showThemeToggle && (
        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label="Toggle theme"
        >
          {resolvedTheme ? isDark ? <Sun /> : <Moon /> : <span className="size-4" />}
        </button>
      )}
    </header>
  );
}
