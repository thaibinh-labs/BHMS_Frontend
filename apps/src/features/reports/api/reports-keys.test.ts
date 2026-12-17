// @vitest-environment node
import { reportKeys, reportRefreshPolicy } from './reports-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const q = (queryKey: readonly unknown[]) => ({ queryKey });

test('report keys carry the Property selection as a parameter, not a descriptor field', () => {
  expect(reportKeys.operationalSummary(actor, 'p1,p2')).toEqual([
    'actor',
    'a',
    'v1',
    { module: 'reports', resource: 'operational-summary' },
    { scope: 'p1,p2' },
  ]);
});

test('refresh matches this actor and revision, and only report reads', () => {
  const policy = reportRefreshPolicy(actor);
  const page = reportKeys.operationalPage(actor, 'rooms', {
    scope: '',
    criteria: '',
    page: 1,
  });

  expect(policy(q(reportKeys.operationalSummary(actor, '')))).toBe(true);
  expect(policy(q(page))).toBe(true);
  expect(
    policy(
      q(reportKeys.operationalSummary({ ...actor, accessVersion: 'v2' }, '')),
    ),
  ).toBe(false);
  expect(
    policy(
      q(
        reportKeys.operationalSummary({ id: 'other', accessVersion: 'v1' }, ''),
      ),
    ),
  ).toBe(false);
  expect(
    policy(q(['actor', 'a', 'v1', { module: 'invoices', resource: 'x' }])),
  ).toBe(false);
});
