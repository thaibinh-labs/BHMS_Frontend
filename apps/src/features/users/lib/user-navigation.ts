export const usersListHref = (search: string) => {
  const fallback = '/app/users?scope=all';
  const value = new URLSearchParams(search).get('returnTo');
  if (!value) return fallback;

  try {
    const url = new URL(value, 'https://bhms.local');
    if (
      url.origin !== 'https://bhms.local' ||
      url.pathname !== '/app/users' ||
      url.hash ||
      url.searchParams.get('scope') !== 'all' ||
      [...url.searchParams.keys()].some(
        (key) => !['scope', 'q', 'page'].includes(key),
      )
    )
      return fallback;

    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};

export const userDetailHref = (id: string, listSearch: string) => {
  const params = new URLSearchParams({
    scope: 'all',
    returnTo: `/app/users?${listSearch}`,
  });

  return `/app/users/${id}?${params}`;
};

/** Global Users and Access lists share a workspace, never a delegated scope. */
export const userWorkspaceReturnHref = (search: string) => {
  const value = new URLSearchParams(search).get('returnTo');
  if (!value) return usersListHref(search);

  try {
    const url = new URL(value, 'https://bhms.local');
    const allowed =
      url.pathname === '/app/users'
        ? ['scope', 'q', 'page']
        : url.pathname === '/app/access'
          ? ['scope', 'tab', 'q', 'page']
          : [];
    if (
      url.origin !== 'https://bhms.local' ||
      url.hash ||
      !allowed.length ||
      url.searchParams.getAll('scope').length !== 1 ||
      url.searchParams.get('scope') !== 'all' ||
      [...url.searchParams.keys()].some((key) => !allowed.includes(key))
    )
      return '/app/users?scope=all';

    return `${url.pathname}${url.search}`;
  } catch {
    return '/app/users?scope=all';
  }
};

type Location = { pathname: string; search: string; hash: string };

export const isUserTabNavigation = (current: Location, next: Location) => {
  if (
    !/^\/app\/users\/[0-9a-f-]{36}\/?$/i.test(current.pathname) ||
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
