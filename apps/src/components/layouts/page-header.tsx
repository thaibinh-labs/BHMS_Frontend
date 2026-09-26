import * as React from 'react';
import { Link } from 'react-router';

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
      {breadcrumbs && (
        <nav
          aria-label="Breadcrumb"
          className="mb-2 flex flex-wrap gap-2 text-xs text-muted-foreground"
        >
          {breadcrumbs.map((item, index) => (
            <React.Fragment key={`${item.label}-${index}`}>
              <span>{index > 0 && ' / '}</span>
              {item.href && index !== breadcrumbs.length - 1 ? (
                <Link
                  className="hover:text-foreground hover:underline"
                  to={item.href}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={
                    index === breadcrumbs.length - 1 ? 'page' : undefined
                  }
                >
                  {item.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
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
