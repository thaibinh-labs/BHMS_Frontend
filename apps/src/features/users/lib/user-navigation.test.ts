import {
  userDetailHref,
  usersListHref,
  userWorkspaceReturnHref,
  isUserTabNavigation,
} from './user-navigation';

test('account detail returns to its validated global list with search and page', () => {
  const detail = userDetailHref('target', 'scope=all&q=login&page=2');
  expect(usersListHref(detail.split('?')[1])).toBe(
    '/app/users?scope=all&q=login&page=2',
  );
});

test.each([
  'https://example.com/app/users?scope=all',
  '//example.com/app/users?scope=all',
  '/app/users?propertyId=other',
  '/app/access?scope=all',
  '/app/users?scope=all&unsupported=true',
  '/app/users?scope=all#fragment',
])('rejects unsafe account list return location %s', (returnTo) => {
  expect(usersListHref(new URLSearchParams({ returnTo }).toString())).toBe(
    '/app/users?scope=all',
  );
});

const location = (
  search: string,
  pathname = '/app/users/00000000-0000-4000-8000-000000000002',
  hash = '',
) => ({ pathname, search, hash });

test('tab-only navigation preserves an exact global user workspace', () => {
  expect(
    isUserTabNavigation(
      location('?scope=all&returnTo=%2Fapp%2Fusers'),
      location('?tab=access&returnTo=%2Fapp%2Fusers&scope=all'),
    ),
  ).toBe(true);
  expect(
    isUserTabNavigation(
      location('?scope=all&tab=access'),
      location('?scope=all&tab=account'),
    ),
  ).toBe(true);
});

test.each([
  location('?scope=all&tab=access&q=other'),
  location('?scope=all&tab=access&propertyId=other'),
  location('?scope=all&tab=access&tab=account'),
  location('?scope=other&tab=access'),
  location(
    '?scope=all&tab=access',
    '/app/users/00000000-0000-4000-8000-000000000003',
  ),
  location('?scope=all&tab=access', undefined, '#changed'),
  location('?scope=all&tab=unknown'),
])('other navigation retains the discard guard: %j', (next) => {
  expect(isUserTabNavigation(location('?scope=all'), next)).toBe(false);
});

test('global Access return preserves only allowlisted list state', () => {
  const search = new URLSearchParams({
    returnTo: '/app/access?scope=all&tab=users&q=staff&page=2',
  }).toString();
  expect(userWorkspaceReturnHref(search)).toBe(
    '/app/access?scope=all&tab=users&q=staff&page=2',
  );
});

test.each([
  '/app/access?propertyId=other&tab=users',
  '/app/access?scope=all&scope=all',
  '//evil.test/app/access?scope=all',
  '/app/access?scope=all#fragment',
  '/app/access?scope=all&unsupported=1',
])('workspace rejects unsafe or incompatible return %s', (returnTo) => {
  expect(
    userWorkspaceReturnHref(new URLSearchParams({ returnTo }).toString()),
  ).toBe('/app/users?scope=all');
});
