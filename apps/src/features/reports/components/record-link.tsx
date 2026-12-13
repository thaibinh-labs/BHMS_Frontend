import type * as React from 'react';

import { TablePrimaryLink } from '@/components/data-display';

/** A table link to a record, or its plain text when the caller may not open the record. */
export const RecordLink = ({
  href,
  children,
}: {
  href: string | null;
  children: React.ReactNode;
}) =>
  href ? <TablePrimaryLink href={href}>{children}</TablePrimaryLink> : children;
