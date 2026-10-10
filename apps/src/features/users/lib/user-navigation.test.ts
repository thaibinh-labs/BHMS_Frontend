import { userDetailHref, usersListHref } from './user-navigation';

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
