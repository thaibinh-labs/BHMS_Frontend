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
      'mb-5 flex flex-col gap-3 border-b pb-4 lg:flex-row lg:items-end lg:justify-between',
      className,
    )}
    {...props}
  >
    <div className="min-w-0">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="mb-2">
          <Breadcrumb4 items={breadcrumbs} />
        </div>
      )}
      <h1 className="text-xl font-semibold tracking-tight text-foreground">
        {title}
      </h1>
      {description && (
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      )}
    </div>
    {actions && (
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    )}
  </header>
);
