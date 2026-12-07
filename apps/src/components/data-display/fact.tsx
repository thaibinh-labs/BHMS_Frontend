import type * as React from 'react';

/** One labelled value of a record, inside a `<dl>`. `wide` spans two columns of the grid. */
export const Fact = ({
  label,
  children,
  hint,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
  wide?: boolean;
}) => (
  <div
    className={wide ? 'min-w-0 space-y-1 sm:col-span-2' : 'min-w-0 space-y-1'}
  >
    <dt className="text-metadata text-muted-foreground">{label}</dt>
    <dd className="min-w-0 whitespace-pre-line text-body font-medium [overflow-wrap:anywhere]">
      {children}
    </dd>
    {hint && (
      <p className="text-metadata font-normal text-muted-foreground">{hint}</p>
    )}
  </div>
);
