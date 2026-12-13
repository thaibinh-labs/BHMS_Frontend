import { useLocation } from 'react-router';

import { parseAppPath } from '@/lib/safe-url';

const reportPage = (pathname: string) =>
  pathname === '/app' || /^\/app\/reports\/[a-z-]+$/.test(pathname);

/** The page a record was opened from, when it is the dashboard or a report; anything else is ignored. */
export const reportReturnPath = (value: string | null | undefined) =>
  parseAppPath(value, reportPage);

/** Adds the report page to a record link so its back button returns there with the report's filters. */
export const withReportReturn = (href: string, returnTo: string) =>
  `${href}${href.includes('?') ? '&' : '?'}returnTo=${encodeURIComponent(returnTo)}`;

/** Where a record page's back button goes: the report it was opened from, else `fallback`. */
export const useReportReturn = (fallback: string) =>
  reportReturnPath(new URLSearchParams(useLocation().search).get('returnTo')) ??
  fallback;
