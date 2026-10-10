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
