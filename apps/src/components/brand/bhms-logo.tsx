import * as React from 'react';

import { cn } from '@/utils/cn';

type BHMSLogoProps = {
  className?: string;
  markClassName?: string;
  nameClassName?: string;
  showName?: boolean;
};

export const BHMSLogo = ({
  className,
  markClassName,
  nameClassName,
  showName = true,
}: BHMSLogoProps) => (
  <span
    aria-label="BHMS"
    className={cn('inline-flex shrink-0 items-center gap-0.75', className)}
    role="img"
  >
    <img
      alt=""
      className={cn('block size-10 shrink-0 object-contain', markClassName)}
      src="/brand/bhms-logo.png"
    />
    {showName && (
      <span
        className={cn(
          'whitespace-nowrap font-sans text-[1.75rem] font-extrabold leading-none tracking-[0.02em] text-foreground',
          nameClassName,
        )}
      >
        BHMS
      </span>
    )}
  </span>
);
