import * as React from 'react';

import { Breadcrumb4 } from '@/components/ui/breadcrumb/breadcrumb4';
import { cn } from '@/utils/cn';

type BreadcrumbItem = { label: string; href?: string };

export type PageHeaderProps = React.HTMLAttributes<HTMLDivElement> & {
  title: string;
  description?: string;
  breadcrumbs?: readonly BreadcrumbItem[];
  actions?: React.ReactNode;
};

export const PageHeader = ({
  title,
  description,
  breadcrumbs,
  actions,
  className,
  ...props
}: PageHeaderProps) => (
  <header
    className={cn(
      'w-full border-b border-border bg-card',
      className,
    )}
    {...props}
  >
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 py-5 sm:px-6 sm:py-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
      <div className="min-w-0 space-y-toolbar">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumb4 items={breadcrumbs} />
        )}
        <h1 className="break-words text-page-title tracking-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="max-w-3xl break-words text-body text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex min-w-0 flex-wrap items-center gap-toolbar lg:max-w-[40%] lg:justify-end">
          {actions}
        </div>
      )}
    </div>
  </header>
);
