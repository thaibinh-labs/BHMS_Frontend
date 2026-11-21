import * as React from 'react';

import { cn } from '@/utils/cn';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../tooltip';

import { Button, type ButtonProps } from './button';
import { IconHoverUnderline } from './icon-hover-underline';

/**
 * The icon-only control used across modules: ghost, primary colour, underline on hover or focus,
 * and a tooltip. `label` is the accessible name; `tooltip` replaces the visible text when it
 * differs (a copy button swaps it to a confirmation).
 */
export const IconActionButton = React.forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, 'variant' | 'size' | 'aria-label' | 'asChild'> & {
    label: string;
    tooltip?: string;
  }
>(({ label, tooltip, className, children, ...props }, ref) => (
  <TooltipProvider delayDuration={250}>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'group shrink-0 text-primary hover:bg-transparent active:text-primary-active',
            className,
          )}
          aria-label={label}
          {...props}
        >
          <IconHoverUnderline>{children}</IconHoverUnderline>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
));

IconActionButton.displayName = 'IconActionButton';
