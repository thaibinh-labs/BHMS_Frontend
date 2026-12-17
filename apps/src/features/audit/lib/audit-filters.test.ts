// @vitest-environment node
import type { AuditLocation } from '@/config/audit-navigation';

import {
  auditDate,
  auditActorDates,
  auditDraft,
  auditDraftLocation,
  auditEntryFilters,
  localAuditDate,
} from './audit-filters';

const location: AuditLocation = {
  propertyId: null,
  filters: {},
  range: 'recent',
};

test('Vietnamese custom input preserves inclusive/exclusive offset-aware instants', () => {
  const draft = {
    ...auditDraft(location),
    period: 'custom' as const,
    from: '2026-10-20T07:00',
    until: '2026-10-21T07:00',
  };
  const next = auditDraftLocation(draft, null);
  expect(next.filters).toMatchObject({
    fromUtc: '2026-10-20T07:00:00+07:00',
    toUtc: '2026-10-21T07:00:00+07:00',
  });
  expect(localAuditDate('2026-10-20T00:00:00Z')).toBe(draft.from);
  expect(auditDate('2026-10-20T00:00:00Z')).toContain('07:00');
  expect(auditDate('2026-10-20T00:00:00Z')).toContain('2026');
  expect(
    auditActorDates({ ...draft, resourceId: 'unrelated-invalid-id' }),
  ).toEqual({
    fromUtc: '2026-10-20T07:00:00+07:00',
    toUtc: '2026-10-21T07:00:00+07:00',
  });
});

test('thirty days materializes custom boundaries while exact-target history stays unbounded', () => {
  const next = auditDraftLocation(
    { ...auditDraft(location), period: 'month' },
    null,
    new Date('2026-10-22T12:00:00Z'),
  );
  expect(next.range).toBe('custom');
  expect(next.filters.fromUtc).toBe('2026-09-22T12:00:00.000Z');
  expect(() =>
    auditDraftLocation({ ...auditDraft(location), period: 'history' }, null),
  ).toThrow();
  expect(
    auditDraftLocation(
      {
        ...auditDraft(location),
        period: 'history',
        workflowReference: 'history',
      },
      null,
    ).filters.fromUtc,
  ).toBeUndefined();
});

test('entry reset keeps its target and period but drops incidental filters', () => {
  expect(
    auditEntryFilters({
      ...location,
      range: 'history',
      filters: {
        workflowReference: 'chain',
        outcome: 'Denied',
        actorKind: 'User',
      },
    }),
  ).toMatchObject({
    range: 'history',
    filters: { workflowReference: 'chain' },
  });
  expect(() =>
    auditDraftLocation({ ...auditDraft(location), period: 'custom' }, null),
  ).toThrow();
});
