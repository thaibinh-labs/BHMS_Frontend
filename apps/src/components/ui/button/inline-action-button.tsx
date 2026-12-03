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
 * The borderless action used inside content and table rows: ghost, primary colour, and an
 * underline on hover or focus. It takes an icon, a short text, or both. `label` is the accessible
 * name. An icon-only button shows `label` (or `tooltip`) as a tooltip; one with visible text
 * passes `tooltip={false}`.
 */
export const InlineActionButton = React.forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, 'variant' | 'size' | 'aria-label' | 'asChild'> & {
    label: string;
    tooltip?: string | false;
    size?: 'icon' | 'sm';
  }
>(({ label, tooltip, size = 'icon', className, children, ...props }, ref) => {
  const button = (
    <Button
      ref={ref}
      type="button"
      variant="tertiary"
      size={size}
      className={cn(
        'group shrink-0 text-primary hover:bg-transparent active:text-primary-active',
        className,
      )}
      aria-label={label}
      {...props}
    >
      <IconHoverUnderline>{children}</IconHoverUnderline>
    </Button>
  );

  if (tooltip === false) return button;

  return (
    <TooltipProvider delayDuration={250}>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{tooltip ?? label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

InlineActionButton.displayName = 'InlineActionButton';
