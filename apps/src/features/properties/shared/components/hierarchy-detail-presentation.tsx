import { type ComponentProps, type ReactNode } from 'react';

import { TableDetailLink } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { Card } from '@/components/ui/card';
import { useTranslate } from '@/lib/i18n/instance';

export const HierarchyDetailSection = ({
  children,
  ...props
}: Pick<
  ComponentProps<typeof PageSection>,
  'title' | 'description' | 'actions' | 'children'
>) => (
  <Card className="min-w-0 p-card">
    <PageSection {...props}>
      <div className="border-t pt-form">{children}</div>
    </PageSection>
  </Card>
);

export const HierarchyFact = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 whitespace-pre-line text-sm font-medium [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);

export const HierarchyDetailLink = ({
  to,
  label,
}: {
  to: string;
  label: string;
}) => {
  const t = useTranslate();

  return (
    <TableDetailLink
      to={to}
      label={t('properties:viewDetailsForValue', { v0: label })}
    />
  );
};
