const base = 'http://app.invalid';

// Backslashes and control characters let browsers reinterpret a path as another origin.
const hasUnsafeCharacter = (value: string) =>
  [...value].some((character) => {
    const code = character.charCodeAt(0);

    return character === '\\' || code < 0x20 || code === 0x7f;
  });

/**
 * Returns `value` as an in-app path when it is a plain same-origin path that
 * `allow` accepts, otherwise null. A nested `returnTo` must pass the same checks.
 */
export const parseAppPath = (
  value: string | null | undefined,
  allow: (pathname: string) => boolean,
  depth = 0,
): string | null => {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  if (hasUnsafeCharacter(value) || depth > 2) return null;
  const url = new URL(value, base);
  if (url.origin !== base || !allow(url.pathname)) return null;
  const nested = url.searchParams.get('returnTo');
  if (nested !== null && parseAppPath(nested, allow, depth + 1) === null)
    return null;

  return `${url.pathname}${url.search}${url.hash}`;
};
