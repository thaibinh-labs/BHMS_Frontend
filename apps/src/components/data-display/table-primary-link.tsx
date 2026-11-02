import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { standaloneLinkDecoration } from '@/components/ui/link';

/** Primary-cell navigation for compact DataTable rows. */
export const TablePrimaryLink = ({
  href,
  children,
  underlineOnHover = true,
}: {
  href: string;
  children: ReactNode;
  underlineOnHover?: boolean;
}) => (
  <Link
    className={`flex min-h-11 w-full min-w-0 items-center break-words text-primary transition-colors ${underlineOnHover ? standaloneLinkDecoration : 'group no-underline underline-offset-4'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
    to={href}
  >
    {children}
  </Link>
);
