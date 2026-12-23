'use client';

import { useState, type ReactNode } from 'react';
import { Sidebar } from '@/components/ui/sidebar';
import { Header } from '@/components/ui/header';
import { cn } from 'cn';

export function AppShell({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const toggleSidebar = () => setIsCollapsed((prev) => !prev);

  return (
    <div className="min-h-svh">
      <Sidebar
        isCollapsed={isCollapsed}
        onToggle={toggleSidebar}
        isMobileOpen={isMobileOpen}
        onMobileClose={() => setIsMobileOpen(false)}
      />

      <div
        className={cn(
          'flex min-h-svh min-w-0 flex-col transition-[margin] duration-300 ease-in-out',
          isCollapsed ? 'md:ml-16' : 'md:ml-60',
        )}
      >
        <Header
          breadcrumbs={['SquidFlag']}
          showThemeToggle
          onMenuClick={() => setIsMobileOpen(true)}
        />

        <main className="flex flex-1 flex-col p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
