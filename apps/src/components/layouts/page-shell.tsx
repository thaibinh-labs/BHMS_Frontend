import { useId, type HTMLAttributes } from 'react';

import { Head } from '@/components/seo/head';
import { cn } from '@/utils/cn';

import { PageActionBar } from './page-action-bar';
import { PageBreadcrumb } from './page-breadcrumb';
import { PageFrame } from './page-frame';
import type { PageAction, PageBreadcrumbItem, PageWidth } from './page-types';

export type PageShellProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  title: string;
  breadcrumbs?: readonly PageBreadcrumbItem[];
  actions?: readonly PageAction[];
  breadcrumbCollapse?: 'none' | 'leading';
  contentWidth?: PageWidth;
  headingPresentation?: 'hidden' | 'compact';
};

export const PageShell = ({
  title,
  breadcrumbs = [],
  actions = [],
  breadcrumbCollapse = 'none',
  contentWidth = 'fluid',
  headingPresentation = 'hidden',
  children,
  ...props
}: PageShellProps) => {
  const headingId = useId();
  if (!title.trim()) throw new Error('PageShell requires a nonempty title.');
  return (
    <PageFrame
      {...props}
      navigation={
        (breadcrumbs.length > 0 ||
          actions.some((action) => action.visible !== false)) && (
          <div className="flex min-w-0 flex-wrap items-center gap-toolbar pb-4">
            {breadcrumbs.length > 0 && (
              <div className="min-w-0 flex-1 basis-64">
                <PageBreadcrumb
                  items={breadcrumbs}
                  collapse={breadcrumbCollapse}
                />
              </div>
            )}
            {actions.some((action) => action.visible !== false) && (
              <div className="min-w-0 flex-1 basis-96">
                <PageActionBar actions={actions} />
              </div>
            )}
          </div>
        )
      }
    >
      <Head title={title} />
      <div
        className={cn(
          'page-content space-y-section',
          `page-content--${contentWidth}`,
        )}
      >
        <h1
          id={headingId}
          className={
            headingPresentation === 'hidden'
              ? 'sr-only'
              : 'break-words text-page-title'
          }
        >
          {title}
        </h1>
        {children}
      </div>
    </PageFrame>
  );
};
