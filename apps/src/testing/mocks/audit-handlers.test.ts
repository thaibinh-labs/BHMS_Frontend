import { auditApi } from '@/features/audit/api/audit';

import { fixtureIds } from './access-fixtures';
import { auditFixtureDetails, auditInactiveActorId } from './audit-fixtures';
import { createAuditHandlers, type AuditMockReader } from './audit-handlers';
import { server } from './server';

const owner: AuditMockReader = {
  id: 'reader',
  accessVersion: 'version-1',
  hasGlobalAccess: true,
  propertyIds: [fixtureIds.propertyA, fixtureIds.propertyB],
};

const staff: AuditMockReader = {
  ...owner,
  id: 'audit-only-reader',
  hasGlobalAccess: false,
  propertyIds: [fixtureIds.propertyA],
};

test('synthetic audit-only scope excludes global/Q and retains inactive historical actors', async () => {
  server.use(...createAuditHandlers(() => staff));
  const events = await auditApi.list({ propertyId: fixtureIds.propertyA });
  expect(events.items.length).toBeGreaterThan(1);
  expect(
    events.items.every(
      (event) => (event.property?.id ?? null) === fixtureIds.propertyA,
    ),
  ).toBe(true);
  const actors = await auditApi.actors({ propertyId: fixtureIds.propertyA });
  expect(actors.items).toContainEqual(
    expect.objectContaining({ id: auditInactiveActorId, isActive: false }),
  );
  await expect(
    auditApi.list({ propertyId: fixtureIds.propertyB }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    auditApi.detail(auditFixtureDetails[0].event.id),
  ).rejects.toMatchObject({ status: 404 });
});

test('event cursors preserve effective dates and bind reader, revision, purpose, and current scope', async () => {
  let reader = { ...staff };
  server.use(...createAuditHandlers(() => reader));
  const first = await auditApi.list({
    propertyId: fixtureIds.propertyA,
    limit: 1,
  });
  const next = await auditApi.list(
    { cursor: first.nextCursor! },
    { propertyId: fixtureIds.propertyA },
  );
  expect(next.items[0].id).not.toBe(first.items[0].id);
  expect(next.effectiveToUtc).toBe(first.effectiveToUtc);
  await expect(
    auditApi.actors({ cursor: first.nextCursor! }),
  ).rejects.toMatchObject({ status: 400 });
  reader = { ...reader, accessVersion: 'new-revision' };
  await expect(
    auditApi.list({ cursor: first.nextCursor! }),
  ).rejects.toMatchObject({
    status: 400,
    fieldErrors: { cursor: ['Restart search.'] },
  });
  reader = { ...staff, id: 'different-reader' };
  await expect(
    auditApi.list({ cursor: first.nextCursor! }),
  ).rejects.toMatchObject({ status: 400 });
  reader = { ...staff, propertyIds: [fixtureIds.propertyB] };
  await expect(
    auditApi.list({ cursor: first.nextCursor! }),
  ).rejects.toMatchObject({ status: 404 });
});

test('exact resources include older history and unknown historical codes are searchable', async () => {
  server.use(...createAuditHandlers(() => owner));
  const resource = await auditApi.list({
    resourceType: 'Property',
    resourceId: fixtureIds.propertyA,
  });
  expect(resource.effectiveFromUtc).toBeNull();
  expect(
    resource.items.some((event) => event.occurredAtUtc.startsWith('2025')),
  ).toBe(true);
  const unknown = await auditApi.list({ action: 'Historical.CustomAction' });
  expect(unknown.items).toHaveLength(1);
  expect((await auditApi.list({ action: 'NeverRecorded' })).items).toEqual([]);
});

test('synthetic detail demonstrates redaction and stale/unauthenticated failures without payload fallback', async () => {
  server.use(...createAuditHandlers(() => staff));
  const detail = await auditApi.detail(auditFixtureDetails[1].event.id, {
    propertyId: fixtureIds.propertyA,
  });
  expect(detail).toMatchObject({
    businessReason: null,
    isBusinessReasonRedacted: true,
    actorAccessSnapshot: { isRedacted: true },
  });
  expect(
    detail.changes.every(
      (change) =>
        change.isRedacted && change.before === null && change.after === null,
    ),
  ).toBe(true);
  server.use(...createAuditHandlers(() => ({ ...staff, propertyIds: [] })));
  await expect(auditApi.filterOptions()).rejects.toMatchObject({ status: 403 });
  server.use(...createAuditHandlers(() => null));
  await expect(auditApi.filterOptions()).rejects.toMatchObject({ status: 401 });
});

test('synthetic masking clears neutral references together with hidden values', async () => {
  const record = auditFixtureDetails[1];
  const original = record.references;
  record.references = [
    {
      type: 'Role',
      id: '20000000-0000-4000-8000-000000000001',
      propertyId: fixtureIds.propertyA,
      current: { code: null, name: 'Must remain hidden' },
    },
  ];

  try {
    server.use(...createAuditHandlers(() => staff));
    const detail = await auditApi.detail(record.event.id, {
      propertyId: fixtureIds.propertyA,
    });
    expect(detail.references).toEqual([]);
    expect(JSON.stringify(detail)).not.toContain('Must remain hidden');
  } finally {
    record.references = original;
  }
});
