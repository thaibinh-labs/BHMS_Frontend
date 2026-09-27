import * as React from 'react';

import { cn } from '@/utils/cn';

export const PageContainer = ({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'mx-auto w-full max-w-[1440px] space-y-section px-4 py-6 sm:px-6 lg:px-8',
      className,
    )}
    {...props}
  >
    {children}
  </div>
);
