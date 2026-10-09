import { accessDetailHref, accessListHref } from './access-navigation';

test('preserves list tab, query and page while keeping detail scope authoritative', () => {
  const href = accessDetailHref(
    '/app/access/roles/new',
    '?scope=all',
    'scope=all&tab=roles&q=manager&page=2',
  );
  expect(accessListHref(href.split('?')[1], '?scope=all')).toBe(
    '/app/access?scope=all&tab=roles&q=manager&page=2',
  );
});

test.each([
  'https://other.example/app/access?scope=all',
  '/app/users?scope=all',
  '/app/access?propertyId=other',
  '/app/access?scope=all&unexpected=1',
  '/app/access?scope=all#fragment',
])('rejects incompatible or unsafe list return target %s', (returnTo) => {
  expect(
    accessListHref(new URLSearchParams({ returnTo }).toString(), '?scope=all'),
  ).toBe('/app/access?scope=all');
});
