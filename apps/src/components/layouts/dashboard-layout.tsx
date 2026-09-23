import * as React from 'react';
import { NavLink } from 'react-router';

import { getNavigationItems } from '@/app/route-catalog';
import { cn } from '@/utils/cn';

const NavigationItems = ({ surface }: { surface: 'sidebar' | 'mobile' }) => (
  <nav
    aria-label={
      surface === 'sidebar' ? 'Điều hướng chính' : 'Điều hướng di động'
    }
    className={
      surface === 'sidebar' ? 'space-y-1' : 'flex gap-2 overflow-x-auto'
    }
  >
    {getNavigationItems(surface).map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground',
              isActive && 'bg-muted text-foreground',
            )
          }
          key={item.id}
          to={item.href}
        >
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      );
    })}
  </nav>
);

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background p-4 sm:px-6">
        <span className="text-sm font-semibold tracking-wide">BHMS</span>
      </header>
      <div className="md:grid md:grid-cols-[16rem_1fr]">
        <aside className="hidden border-r bg-background p-4 md:block">
          <NavigationItems surface="sidebar" />
        </aside>
        <div>
          <div className="border-b bg-background p-2 md:hidden">
            <NavigationItems surface="mobile" />
          </div>
          <main className="p-4 sm:px-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
