// @vitest-environment node
import { expect, test } from 'vitest';

import { contractKeys, contractRefreshPolicy } from './contract-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const q = (queryKey: readonly unknown[]) => ({ queryKey });

test('search keys hold no holder name, only an opaque id and the page', () => {
  const key = contractKeys.search(actor, 'p', {
    criteria: 'HD||draft||',
    holder: 7,
    page: 2,
  });

  expect(key).toEqual([
    'actor',
    'a',
    'v1',
    { module: 'contracts', resource: 'contract-search', propertyId: 'p' },
    { criteria: 'HD||draft||', holder: 7, page: 2 },
  ]);
});

test('refresh matches only current-revision Contract reads at the Property', () => {
  const policy = contractRefreshPolicy(actor, 'p');

  expect(policy(q(contractKeys.contract(actor, 'p', 'c')))).toBe(true);
  expect(
    policy(
      q(
        contractKeys.search(actor, 'p', {
          criteria: '',
          holder: 'none',
          page: 1,
        }),
      ),
    ),
  ).toBe(true);
  expect(policy(q(contractKeys.contract(actor, 'other', 'c')))).toBe(false);
  expect(
    policy(
      q(contractKeys.contract({ ...actor, accessVersion: 'old' }, 'p', 'c')),
    ),
  ).toBe(false);
});
