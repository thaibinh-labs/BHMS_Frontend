import * as React from 'react';

import { cn } from '@/utils/cn';

type RentixLogoProps = {
  className?: string;
  markClassName?: string;
  showName?: boolean;
};

export const RentixLogo = ({
  className,
  markClassName,
  showName = true,
}: RentixLogoProps) => (
  <span
    aria-label="Rentix"
    className={cn('inline-flex shrink-0 items-center gap-0.75', className)}
    role="img"
  >
    <img
      alt=""
      className={cn(
        'block size-10 shrink-0 object-contain grayscale',
        markClassName,
      )}
      src="/brand/rentix-mark.png"
    />
    {showName && (
      <span className="whitespace-nowrap font-sans text-[1.75rem] font-extrabold leading-none tracking-[0.02em] text-foreground">
        Renti<span className="text-foreground">x</span>
      </span>
    )}
  </span>
);
