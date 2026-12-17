// @vitest-environment node
import { QueryClient } from '@tanstack/react-query';

import { propertyQueryPolicy } from '@/lib/query-keys';

import { tenantKeys, tenantRefreshPolicy } from './tenant-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const q = (queryKey: readonly unknown[]) => ({ queryKey });

test('search keys hold no criteria, only an opaque id and the page', () => {
  const key = tenantKeys.search(actor, 'p', { criteria: 7, page: 2 });

  expect(key).toEqual([
    'actor',
    'a',
    'v1',
    { module: 'tenants', resource: 'tenant-search', propertyId: 'p' },
    { criteria: 7, page: 2 },
  ]);
});

test('refresh matches only current-revision Tenant reads at the Property', () => {
  const policy = tenantRefreshPolicy(actor, 'p');

  expect(policy(q(tenantKeys.tenant(actor, 'p', 't')))).toBe(true);
  expect(
    policy(q(tenantKeys.search(actor, 'p', { criteria: 'none', page: 1 }))),
  ).toBe(true);
  expect(policy(q(tenantKeys.tenant(actor, 'other', 't')))).toBe(false);
  expect(
    policy(q(tenantKeys.tenant({ ...actor, accessVersion: 'old' }, 'p', 't'))),
  ).toBe(false);
});

test('a Property switch cancels the module queries of the old Property', async () => {
  const client = new QueryClient();
  const key = tenantKeys.search(actor, 'p', { criteria: 'none', page: 1 });
  let aborted = false;
  const pending = client.fetchQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      new Promise((_, reject) =>
        signal.addEventListener('abort', () => {
          aborted = true;
          reject(new Error('aborted'));
        }),
      ),
  });
  const settled = pending.catch(() => undefined);

  await client.cancelQueries({ predicate: propertyQueryPolicy(actor, 'p') });

  await settled;
  expect(aborted).toBe(true);
});
