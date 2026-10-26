import type { ReactNode } from 'react';

/** Underline treatment for icon-only controls without a hover surface. */
export const IconHoverUnderline = ({ children }: { children: ReactNode }) => (
  <span className="relative inline-flex after:absolute after:inset-x-0 after:-bottom-1 after:border-b after:border-current after:opacity-0 after:transition-opacity group-hover:after:opacity-100 group-focus-visible:after:opacity-100 group-active:after:opacity-100 motion-reduce:after:transition-none">
    {children}
  </span>
);
