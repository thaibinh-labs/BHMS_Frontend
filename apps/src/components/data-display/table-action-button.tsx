import type { LucideIcon } from 'lucide-react';

import { IconHoverUnderline } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';

/** Compact icon action for DataTable action columns that runs a command instead of navigating. */
export const TableActionButton = ({
  icon: Icon,
  label,
  tone = 'primary',
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  tone?: 'primary' | 'destructive';
  onClick: () => void;
}) => (
  <TooltipProvider delayDuration={250}>
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            'group inline-flex size-touch shrink-0 items-center justify-center rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            tone === 'destructive' ? 'text-destructive-text' : 'text-primary',
          )}
          onClick={onClick}
        >
          <IconHoverUnderline>
            <Icon className="size-4" aria-hidden="true" />
          </IconHoverUnderline>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);
