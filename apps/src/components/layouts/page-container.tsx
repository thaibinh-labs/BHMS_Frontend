import * as React from 'react';

import {
  Breadcrumb4,
  type Breadcrumb4Item,
} from '@/components/ui/breadcrumb/breadcrumb4';
import { cn } from '@/utils/cn';

export type PageContainerProps = React.HTMLAttributes<HTMLDivElement> & {
  breadcrumbs?: readonly Breadcrumb4Item[];
  actions?: React.ReactNode;
};

export const PageContainer = ({
  children,
  breadcrumbs,
  actions,
  className,
  ...props
}: PageContainerProps) => (
  <div
    className={cn(
      'mx-auto w-full space-y-section bg-background px-content py-6',
      className,
    )}
    data-layout="content"
    {...props}
  >
    {(breadcrumbs?.length || actions) && (
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 pb-4">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="min-w-0">
            <Breadcrumb4 items={breadcrumbs} />
          </div>
        )}
        {actions && (
          <div className="flex min-w-0 flex-wrap items-center gap-toolbar lg:ml-auto lg:justify-end">
            {actions}
          </div>
        )}
      </div>
    )}
    {children}
  </div>
);
