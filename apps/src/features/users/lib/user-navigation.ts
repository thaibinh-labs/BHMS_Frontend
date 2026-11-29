import { matchPath } from 'react-router';

import { appHref, appPagePaths } from '@/config/paths';

export const usersListHref = (search: string) => {
  const fallback = appHref('users', {}, { scope: 'all' });
  const value = new URLSearchParams(search).get('returnTo');
  if (!value) return fallback;

  try {
    const url = new URL(value, 'https://bhms.local');
    if (
      url.origin !== 'https://bhms.local' ||
      url.pathname !== appHref('users') ||
      url.hash ||
      url.searchParams.get('scope') !== 'all' ||
      [...url.searchParams.keys()].some(
        (key) => !['scope', 'q', 'page', 'property'].includes(key),
      )
    )
      return fallback;

    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};

export const userDetailHref = (id: string, listSearch: string) => {
  return appHref(
    'user',
    { userId: id },
    { scope: 'all', returnTo: `${appHref('users')}?${listSearch}` },
  );
};

type Location = { pathname: string; search: string; hash: string };

export const isUserTabNavigation = (current: Location, next: Location) => {
  if (
    !/^[0-9a-f-]{36}$/i.test(
      matchPath(`/app/${appPagePaths.user}`, current.pathname)?.params.userId ??
        '',
    ) ||
    current.pathname !== next.pathname ||
    current.hash !== next.hash
  )
    return false;
  const before = new URLSearchParams(current.search);
  const after = new URLSearchParams(next.search);

  const tab = (params: URLSearchParams) => params.get('tab') ?? 'account';

  if (
    before.getAll('tab').length > 1 ||
    after.getAll('tab').length > 1 ||
    !['account', 'access'].includes(tab(before)) ||
    !['account', 'access'].includes(tab(after)) ||
    tab(before) === tab(after) ||
    before.get('scope') !== 'all' ||
    after.get('scope') !== 'all' ||
    before.has('propertyId') ||
    after.has('propertyId')
  )
    return false;
  before.delete('tab');
  after.delete('tab');
  before.sort();
  after.sort();

  return before.toString() === after.toString();
};
