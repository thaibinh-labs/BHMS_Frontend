import { Eye } from 'lucide-react';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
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
}) => {
  const [open, setOpen] = useState(false);
  const keyboardFocused = useRef(false);
  const pointerFocus = useRef(false);
  const dismiss = () => {
    keyboardFocused.current = false;
    pointerFocus.current = false;
    setOpen(false);
  };
  return (
    <TooltipProvider delayDuration={250}>
      <Tooltip
        open={open}
        onOpenChange={(next) => {
          // Radix closes on ancestor scroll, including the scroll caused by Tab.
          // Keep keyboard help present until blur, activation, or explicit Escape.
          if (next || !keyboardFocused.current) setOpen(next);
        }}
      >
        <TooltipTrigger asChild>
          <Link
            className="group inline-flex size-11 shrink-0 items-center justify-center rounded-control text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            to={to}
            aria-label={`Xem chi tiết ${label}`}
            onPointerDown={() => {
              pointerFocus.current = true;
            }}
            onFocus={() => {
              keyboardFocused.current = !pointerFocus.current;
              if (keyboardFocused.current) setOpen(true);
            }}
            onBlur={dismiss}
            onClick={dismiss}
            onKeyDown={(event) => {
              if (event.key === 'Escape') dismiss();
            }}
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
};
