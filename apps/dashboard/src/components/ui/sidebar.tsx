'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from 'cn';
import {
  Activity,
  Building2,
  Flag,
  FolderKanban,
  GitCompareArrows,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react';

type SidebarProps = {
  isCollapsed: boolean;
  onToggle: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
};

const NAV_ITEMS = [
  {
    label: 'Overview',
    href: '/',
    icon: LayoutDashboard,
  },
  {
    label: 'Projects',
    href: '/projects',
    icon: FolderKanban,
  },
  {
    label: 'Feature flags',
    href: '/flags',
    icon: Flag,
  },
  {
    label: 'Flag comparison',
    href: '/flagComparison',
    icon: GitCompareArrows,
  },
  {
    label: 'Organizations',
    href: '/organizations',
    icon: Building2,
  },
  {
    label: 'Environments',
    href: '/environments',
    icon: Settings,
  },
  {
    label: 'SDK Keys',
    href: '/sdkKeys',
    icon: KeyRound,
  },
  {
    label: 'Activity',
    href: '/activity',
    icon: Activity,
  },
];

export function Sidebar({ isCollapsed, onToggle, isMobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { logout } = useAuth();

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      router.replace('/login');
    }
  };

  const navigation = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-5">
      <span
        className={cn(
          'mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70',
          isCollapsed && 'sr-only',
        )}
      >
        Workspace
      </span>

      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
        const active = isActive(href);

        return (
          <Link
            key={href}
            href={href}
            onClick={onMobileClose}
            title={isCollapsed ? label : undefined}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              isCollapsed && 'justify-center px-0',
            )}
          >
            <Icon
              className={cn(
                'size-4.5 shrink-0 cursor-pointer',
                active
                  ? 'text-sidebar-accent-foreground'
                  : 'text-muted-foreground group-hover:text-sidebar-accent-foreground',
              )}
              strokeWidth={1.8}
            />

            {!isCollapsed && <span className="truncate">{label}</span>}
          </Link>
        );
      })}

      <div className="mt-auto border-t border-sidebar-border pt-4">
        <button
          type="button"
          onClick={() => void handleLogout()}
          title={isCollapsed ? 'Sign out' : undefined}
          className={cn(
            'cursor-pointer flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors',
            'hover:bg-destructive/10 hover:text-destructive',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isCollapsed && 'justify-center px-0',
          )}
        >
          <LogOut className="size-4.5 shrink-0" strokeWidth={1.8} />
          {!isCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </nav>
  );

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onMobileClose}
          className={cn(
            'fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] md:hidden',
            'transition-[opacity,visibility] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isMobileOpen
              ? 'visible pointer-events-auto opacity-100'
              : 'invisible pointer-events-none opacity-0',
          )}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-70 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar',
          'transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'md:transition-[width] md:duration-300 md:ease-in-out',
          'md:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed ? 'md:w-16' : 'md:w-60',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <Link
            href="/"
            onClick={onMobileClose}
            className={cn(
              'flex min-w-0 items-center',
              isCollapsed && 'md:justify-center md:w-full',
            )}
            aria-label="SquidFlag overview"
          >
            <Image
              src="/brand/logo-light.svg"
              alt="SquidFlag"
              width={132}
              height={32}
              priority
              className="h-7 w-auto object-contain dark:hidden"
            />
            <Image
              src="/brand/logo-dark.svg"
              alt="SquidFlag"
              width={132}
              height={32}
              priority
              className="hidden h-7 w-auto object-contain dark:block"
            />
          </Link>

          <button
            type="button"
            onClick={onMobileClose}
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground md:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4 cursor-pointer" />
          </button>

          <button
            type="button"
            onClick={onToggle}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="size-4.5" />
            ) : (
              <PanelLeftClose className="size-4.5" />
            )}
          </button>
        </div>

        {navigation}
      </aside>
    </>
  );
}
