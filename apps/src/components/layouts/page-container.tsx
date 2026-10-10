import type { HTMLAttributes, ReactNode } from 'react';

import {
  Breadcrumb4,
  type Breadcrumb4Item,
} from '@/components/ui/breadcrumb/breadcrumb4';

import { PageFrame } from './page-frame';

export type PageContainerProps = HTMLAttributes<HTMLDivElement> & {
  breadcrumbs?: readonly Breadcrumb4Item[];
  actions?: ReactNode;
};

/** @deprecated Existing consumers only. New pages must use PageShell. */
export const PageContainer = ({
  children,
  breadcrumbs,
  actions,
  ...props
}: PageContainerProps) => (
  <PageFrame
    {...props}
    navigation={
      (breadcrumbs?.length || actions) && (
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
      )
    }
  >
    {children}
  </PageFrame>
);
