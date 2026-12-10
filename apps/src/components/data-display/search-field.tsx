import { Search } from 'lucide-react';
import * as React from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

/** The one search box of the list pages: a label, a leading icon and no submit button. */
export const SearchField = ({
  id,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'type'> & {
  id: string;
  label: string;
}) => (
  <label
    htmlFor={id}
    className={cn(
      'grid w-full min-w-0 gap-2 text-body font-medium sm:max-w-sm',
      className,
    )}
  >
    {label}
    <span className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={id}
        type="search"
        maxLength={100}
        className="min-h-11 pl-9"
        {...props}
      />
    </span>
  </label>
);
