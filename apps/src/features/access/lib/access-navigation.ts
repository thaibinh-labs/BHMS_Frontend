/** Keep list state separate from the detail's authoritative scope. */
export const accessDetailHref = (
  pathname: string,
  contextSearch: string,
  listSearch: string,
) => {
  const params = new URLSearchParams(contextSearch);
  params.set('returnTo', `/app/access${listSearch ? `?${listSearch}` : ''}`);

  return `${pathname}?${params.toString()}`;
};

export const accessListHref = (detailSearch: string, contextSearch: string) => {
  const fallback = `/app/access${contextSearch}`;
  const returnTo = new URLSearchParams(detailSearch).get('returnTo');
  if (!returnTo) return fallback;

  try {
    const url = new URL(returnTo, 'https://bhms.local');
    const scope = new URLSearchParams(contextSearch);
    if (
      url.origin !== 'https://bhms.local' ||
      url.pathname !== '/app/access' ||
      url.hash
    )
      return fallback;
    if (
      ['scope', 'propertyId'].some(
        (key) => url.searchParams.get(key) !== scope.get(key),
      )
    )
      return fallback;
    if (
      [...url.searchParams.keys()].some(
        (key) =>
          !['scope', 'propertyId', 'tab', 'q', 'page', 'status'].includes(key),
      )
    )
      return fallback;

    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};
