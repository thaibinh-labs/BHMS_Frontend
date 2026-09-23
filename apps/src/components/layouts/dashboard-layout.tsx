import * as React from 'react';

type DashboardLayoutProps = {
  children: React.ReactNode;
  sidebarNavigation?: React.ReactNode;
  mobileNavigation?: React.ReactNode;
};

export function DashboardLayout({
  children,
  sidebarNavigation,
  mobileNavigation,
}: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background p-4 sm:px-6">
        <span className="text-sm font-semibold tracking-wide">BHMS</span>
      </header>
      <div className="md:grid md:grid-cols-[16rem_1fr]">
        <aside className="hidden border-r bg-background p-4 md:block">
          {sidebarNavigation}
        </aside>
        <div>
          {mobileNavigation && (
            <div className="border-b bg-background p-2 md:hidden">
              {mobileNavigation}
            </div>
          )}
          <main className="p-4 sm:px-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
