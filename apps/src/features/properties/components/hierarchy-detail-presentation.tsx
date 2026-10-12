import { Eye } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';

import { PageSection } from '@/components/layouts';
import { Card } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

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
}) => (
  <TooltipProvider delayDuration={250}>
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          className="group inline-flex size-11 shrink-0 items-center justify-center rounded-control text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          to={to}
          aria-label={`Xem chi tiết ${label}`}
        >
          <span className="relative inline-flex after:absolute after:inset-x-0 after:-bottom-1 after:border-b after:border-current after:opacity-0 after:transition-opacity group-hover:after:opacity-100 group-focus-visible:after:opacity-100 motion-reduce:after:transition-none">
            <Eye className="size-4" aria-hidden="true" />
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent>Xem chi tiết</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);
