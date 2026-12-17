// @vitest-environment node
import { expect, test } from 'vitest';

import { invoiceKeys, invoiceRefreshPolicy } from './invoice-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const q = (queryKey: readonly unknown[]) => ({ queryKey });

test('search keys hold no recipient name, only an opaque id and the page', () => {
  expect(
    invoiceKeys.search(actor, 'p', { criteria: 'x', recipient: 3, page: 2 }),
  ).toEqual([
    'actor',
    'a',
    'v1',
    { module: 'invoices', resource: 'invoice-search', propertyId: 'p' },
    { criteria: 'x', recipient: 3, page: 2 },
  ]);
});

test('refresh matches only invoice reads at the Property', () => {
  const policy = invoiceRefreshPolicy(actor, 'p');
  const search = (propertyId: string) =>
    invoiceKeys.search(actor, propertyId, {
      criteria: '',
      recipient: 'none',
      page: 1,
    });

  expect(policy(q(search('p')))).toBe(true);
  expect(policy(q(invoiceKeys.draftContracts(actor, 'p')))).toBe(true);
  expect(policy(q(search('other')))).toBe(false);
});
