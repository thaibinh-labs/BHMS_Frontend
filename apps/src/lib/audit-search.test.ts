// @vitest-environment node
import {
  auditActorFiltersSchema,
  auditEventRequestSchema,
  auditFieldErrors,
  auditFiltersSchema,
  auditRequestParameters,
  normalizeAuditFilters,
} from './audit-search';

const id = '10000000-0000-4000-8000-000000000001';

test('normalizes exact codes without restricting historical codes or changing case', () => {
  const filters = normalizeAuditFilters({
    action: ' Old.Action ',
    reasonCode: ' ',
    resourceType: 'Historical',
    resourceId: id,
  });
  expect(filters).toMatchObject({
    action: 'Old.Action',
    reasonCode: undefined,
  });
  expect(auditRequestParameters(filters)).toEqual({
    Action: 'Old.Action',
    ResourceType: 'Historical',
    ResourceId: id,
  });
});

test.each([
  { propertyId: '00000000-0000-0000-0000-000000000000' },
  { resourceId: id },
  { actorKind: 'System', actorId: id },
  { actorKind: 'Other' },
  { outcome: 'Failed' },
  { fromUtc: '2026-10-01T00:00:00Z' },
  { fromUtc: '2026-10-01T00:00:00+99:99', toUtc: '2026-10-02T00:00:00Z' },
  { fromUtc: '2026-10-01T00:00:00Z', toUtc: '2026-09-30T00:00:00Z' },
  { fromUtc: '2026-10-01T00:00:00', toUtc: '2026-10-02T00:00:00Z' },
  { action: 'a'.repeat(129) },
  { limit: 101 },
  { limit: 1.2 },
  { page: 2 },
])('rejects invalid request %#', (input) =>
  expect(auditFiltersSchema.safeParse(input).success).toBe(false),
);

test('supports unrestricted older paired ranges and independent actor limits', () => {
  expect(
    auditFiltersSchema.safeParse({
      fromUtc: '2020-01-01T00:00:00+07:00',
      toUtc: '2026-10-22T00:00:00+07:00',
    }).success,
  ).toBe(true);
  expect(auditActorFiltersSchema.safeParse({ limit: 51 }).success).toBe(false);
  expect(
    auditActorFiltersSchema.safeParse({ search: 'a'.repeat(101) }).success,
  ).toBe(false);
});

test('continuations are cursor-only and preserve opaque bytes for the serializer', () => {
  const cursor = 'private+/=%2F';
  expect(
    auditRequestParameters(auditEventRequestSchema.parse({ cursor })),
  ).toEqual({ Cursor: cursor });
  expect(
    auditEventRequestSchema.safeParse({ cursor, action: 'Property.Updated' })
      .success,
  ).toBe(false);
  expect(auditEventRequestSchema.safeParse({ cursor: '' }).success).toBe(false);
  expect(
    auditEventRequestSchema.safeParse({ cursor: 'a'.repeat(8193) }).success,
  ).toBe(false);
});

test('maps Problem Details field casing without changing unknown/root errors', () => {
  expect(
    auditFieldErrors({
      fieldErrors: {
        'query.ResourceId': ['bad'],
        Cursor: ['stale'],
        Unknown: ['unknown'],
        '': ['root'],
      },
    }),
  ).toEqual({
    resourceId: ['bad'],
    cursor: ['stale'],
    Unknown: ['unknown'],
    '': ['root'],
  });
});
