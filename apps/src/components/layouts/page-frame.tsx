import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** Internal framing shared with the legacy adapter; never owns a main or heading. */
export const PageFrame = ({
  navigation,
  children,
  className,
  onFocusCapture,
  ...props
}: HTMLAttributes<HTMLDivElement> & { navigation?: ReactNode }) => (
  <div
    className={cn(
      'mx-auto w-full min-w-0 space-y-section bg-background px-content py-6',
      className,
    )}
    data-layout="content"
    data-page-frame=""
    onFocusCapture={(event) => {
      onFocusCapture?.(event);
      const target = event.target;
      const frame = event.currentTarget;
      requestAnimationFrame(() => {
        if (
          !(target instanceof HTMLElement) ||
          !target.isConnected ||
          target.closest('[inert], [hidden], [data-state="inactive"]') ||
          target.closest('[data-form-actions]')
        )
          return;
        const footer = frame.querySelector<HTMLElement>(
          '[data-form-actions="sticky"]',
        );
        const rect = target.getBoundingClientRect();
        const header = Math.max(
          0,
          document.querySelector('header')?.getBoundingClientRect().bottom ?? 0,
        );
        const bottom = footer
          ? Math.min(window.innerHeight, footer.getBoundingClientRect().top)
          : window.innerHeight;
        if (rect.top < header || rect.bottom > bottom)
          target.scrollIntoView?.({ block: 'center' });
      });
    }}
    {...props}
  >
    {navigation}
    {children}
  </div>
);
