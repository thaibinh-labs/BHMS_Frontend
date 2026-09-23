import * as React from 'react';

import { cn } from '@/utils/cn';

export const PageContainer = ({
  children,
  className,
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8',
      className,
    )}
  >
    {children}
  </div>
);
