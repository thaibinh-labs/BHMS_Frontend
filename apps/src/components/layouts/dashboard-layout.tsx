import * as React from 'react';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background p-4 sm:px-6">
        <span className="text-sm font-semibold tracking-wide">BHMS</span>
      </header>
      <main className="p-4 sm:px-6">{children}</main>
    </div>
  );
}
