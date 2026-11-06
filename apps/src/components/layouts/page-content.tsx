import { useId, type HTMLAttributes, type ReactNode } from 'react';

import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { PageActionBar } from './page-action-bar';
import type { PageAction } from './page-types';

export const ContentActionBar = ({
  controls,
  actions = [],
  label: providedLabel,
}: {
  controls?: ReactNode;
  actions?: readonly PageAction[];
  label?: string;
}) => {
  const t = useTranslate();

  const label = providedLabel ?? t('common:contentActions');

  return (
    <div
      role="group"
      aria-label={label}
      className="flex min-w-0 flex-wrap items-end gap-toolbar"
    >
      {controls && <div className="min-w-0 flex-1">{controls}</div>}
      {actions.length > 0 && (
        <div className="w-full min-w-0 sm:max-w-md sm:flex-1">
          <PageActionBar actions={actions} label={label} />
        </div>
      )}
    </div>
  );
};

export const PageContent = ({
  toolbar,
  pagination,
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  toolbar?: ReactNode;
  pagination?: ReactNode;
}) => (
  <div className={cn('min-w-0 space-y-section', className)} {...props}>
    {toolbar}
    {children}
    {pagination}
  </div>
);

export const PageSection = ({
  title,
  description,
  actions,
  state,
  children,
  className,
  headingLevel = 2,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title: string;
  description?: ReactNode;
  actions?: readonly PageAction[];
  state?: ReactNode;
  headingLevel?: 2 | 3;
}) => {
  const t = useTranslate();

  const id = useId();

  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <section
      aria-labelledby={id}
      className={cn('min-w-0 space-y-form', className)}
      {...props}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-toolbar">
        <div className="min-w-0 flex-1">
          <Heading id={id} className="break-words text-section-title">
            {title}
          </Heading>
          {description && (
            <div className="mt-1 text-sm text-muted-foreground">
              {description}
            </div>
          )}
        </div>
        {actions && (
          <div className="w-full sm:max-w-md sm:flex-1">
            <PageActionBar
              actions={actions}
              label={t('common:actionsForValue', { v0: title })}
            />
          </div>
        )}
      </div>
      {state ?? children}
    </section>
  );
};

export const EntitySummary = ({
  name,
  status,
  metadata,
  children,
}: {
  name?: string;
  status?: ReactNode;
  metadata?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="min-w-0 space-y-2">
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      {name && <p className="break-words text-page-title">{name}</p>}
      {status}
    </div>
    {metadata && (
      <div className="text-metadata text-muted-foreground">{metadata}</div>
    )}
    {children}
  </div>
);
