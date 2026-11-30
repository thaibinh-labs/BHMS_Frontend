import { env } from '@/config/env';
import { tenantsApi } from '@/features/tenants/api/tenants';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import { fixtureIds, mockRoles, resetAccessFixtures } from './access-fixtures';
import { server } from './server';
import {
  createTenantHandlers,
  mockTenants,
  resetTenantFixtures,
} from './tenant-handlers';

const propertyId = fixtureIds.propertyA;
const an = '60000000-0000-4000-8000-000000000001';
const hidden = '60000000-0000-4000-8000-000000000003';
const collection = `${env.API_URL}${apiRoutes.tenants.collection(propertyId)}`;

const as = (role: FixtureRole) =>
  server.use(...createTenantHandlers(() => role));

// Raw HTTP bypasses tenantsApi and its client-side validation.
const post = (
  url: string,
  body: object,
  headers: Record<string, string> = {},
) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  resetAccessFixtures();
  // Tests grant Tenant write and sensitive-read authority explicitly.
  const manager = mockRoles.find((role) => role.name === 'Manager')!;
  manager.capabilities = manager.capabilities.filter(
    (key) => key !== 'tenant.manage' && key !== 'tenant.sensitive.read',
  );
  resetTenantFixtures();
});

test('search ignores accents and case, and applies the Property scope before the count', async () => {
  as('Owner');

  const all = await tenantsApi.search(propertyId, {});
  expect(all.totalCount).toBe(2);
  expect(all.items.map((item) => item.fullName)).toEqual([
    'Nguyễn Văn An',
    'Trần Thị Đào',
  ]);
  expect(Object.keys(all.items[0]).sort()).toEqual([
    'fullName',
    'id',
    'phone',
    'status',
    'version',
  ]);

  expect(
    (await tenantsApi.search(propertyId, { fullName: 'dao' })).items,
  ).toHaveLength(1);
  expect(
    (await tenantsApi.search(propertyId, { phone: '(0901) 234' })).items[0].id,
  ).toBe(an);
  expect(
    (await tenantsApi.search(propertyId, { documentNumber: 'c1234567' }))
      .totalCount,
  ).toBe(0);
});

test('a Tenant linked only to another Property is hidden with the missing-Tenant response', async () => {
  as('Owner');

  await expect(tenantsApi.detail(propertyId, hidden)).rejects.toMatchObject({
    status: 404,
    code: 'resource_not_found',
  });
  await expect(
    tenantsApi.detail(propertyId, '60000000-0000-4000-8000-0000000000ff'),
  ).rejects.toMatchObject({ status: 404, code: 'resource_not_found' });
});

test('sensitive fields are omitted, not null, without tenant.sensitive.read', async () => {
  as('Owner');
  const full = await tenantsApi.detail(propertyId, an);
  expect(full.identityDocument?.number).toBe('079099000123');
  expect(full.permanentAddress).toBeNull();

  as('Manager');
  const basic = await tenantsApi.detail(propertyId, an);
  expect(basic.phone).toBe('0901 234 567');
  expect('identityDocument' in basic).toBe(false);
  expect('dateOfBirth' in basic).toBe(false);
  expect('permanentAddress' in basic).toBe(false);

  await expect(
    tenantsApi.search(propertyId, { documentNumber: '079099000123' }),
  ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
});

test('create needs tenant.manage and search needs tenant.read', async () => {
  as('Manager');
  await expect(
    tenantsApi.create(propertyId, { fullName: 'Mới' } as never),
  ).rejects.toMatchObject({ status: 403 });

  const cashier = mockRoles.find((role) => role.name === 'CashierAccountant')!;
  cashier.capabilities = cashier.capabilities.filter(
    (key) => key !== 'tenant.read',
  );
  as('CashierAccountant');
  await expect(tenantsApi.search(propertyId, {})).rejects.toMatchObject({
    status: 403,
  });
});

test('create requires an Idempotency-Key, rejects unknown members and returns no personal data', async () => {
  as('Owner');

  const missing = await post(collection, { fullName: 'Mới' });
  expect(missing.status).toBe(400);
  expect((await missing.json()).errors).toHaveProperty('Idempotency-Key');

  const unknown = await post(
    collection,
    { fullName: 'Mới', nickname: 'x' },
    { 'Idempotency-Key': 'k-unknown' },
  );
  expect(unknown.status).toBe(400);

  const created = await post(
    collection,
    { fullName: '  Phạm Mới  ' },
    { 'Idempotency-Key': 'k-1' },
  );
  expect(created.status).toBe(201);
  const body = await created.json();
  expect(Object.keys(body).sort()).toEqual(['id', 'propertyId', 'version']);
  expect(created.headers.get('Location')).toBe(
    apiRoutes.tenants.detail(propertyId, body.id),
  );
  expect((await tenantsApi.detail(propertyId, body.id)).fullName).toBe(
    'Phạm Mới',
  );
});

test('the same key and body replays the first result; a different body conflicts', async () => {
  as('Owner');
  const headers = { 'Idempotency-Key': 'k-replay' };
  const before = mockTenants.length;

  const first = await (
    await post(collection, { fullName: 'A' }, headers)
  ).json();
  const replay = await post(collection, { fullName: 'A' }, headers);
  expect(replay.status).toBe(201);
  expect((await replay.json()).id).toBe(first.id);
  expect(mockTenants).toHaveLength(before + 1);

  const other = await post(collection, { fullName: 'B' }, headers);
  expect(other.status).toBe(409);
  expect((await other.json()).code).toBe('concurrency_conflict');
});

test('a duplicate document number is rejected without naming the other Tenant, hidden ones included', async () => {
  as('Owner');

  for (const number of [' 079099000123 ', 'c1234567']) {
    const response = await post(
      collection,
      {
        fullName: 'Trùng',
        identityDocument: { type: 'other', number },
      },
      { 'Idempotency-Key': `k-${number}` },
    );
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.code).toBe('duplicate_resource');
    expect(body.errors).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/Nguyễn|Lê Hoàng|6000/);
  }
});

test('binding fails before authorization: missing members carry no field key, blank ones do', async () => {
  as('CashierAccountant');
  const headers = { 'Idempotency-Key': 'k-bind' };

  // No tenant.manage, yet binding answers first.
  const noKey = await post(collection, { fullName: 'A' });
  expect(noKey.status).toBe(400);

  for (const body of [
    {},
    { fullName: 'A', nickname: 'x' },
    { fullName: 'A', emergencyContact: { phone: '0901' } },
    { fullName: 'A', identityDocument: { type: 'CCCD' } },
  ]) {
    const response = await post(collection, body, headers);
    expect(response.status).toBe(400);
    const problem = await response.json();
    expect(problem.code).toBe('validation_failed');
    expect(problem.errors).toBeUndefined();
  }

  expect((await post(collection, { fullName: 'A' }, headers)).status).toBe(403);

  as('Owner');
  const blank = await post(
    collection,
    {
      fullName: '  ',
      emergencyContact: { name: ' ', phone: '0901' },
      identityDocument: { type: 'CCCD', number: '' },
    },
    headers,
  );
  expect(blank.status).toBe(400);
  expect(Object.keys((await blank.json()).errors).sort()).toEqual([
    'EmergencyContact.Name',
    'FullName',
    'IdentityDocument.Number',
  ]);
});

const update = (overrides: Record<string, unknown> = {}) => ({
  fullName: 'Nguyễn Văn An',
  phone: '0901 234 567',
  email: '',
  gender: 'male',
  dateOfBirth: '1999-04-01',
  permanentAddress: '',
  occupation: '',
  workplaceOrSchool: '',
  note: '',
  emergencyContact: {
    name: 'Nguyễn Thị Bình',
    relationship: 'Mẹ',
    phone: '0902 000 111',
    email: '',
  },
  identityDocument: {
    type: 'CCCD',
    number: '079099000123',
    issueDate: '2021-06-10',
    issuePlace: '',
  },
  version: 1,
  reason: 'Cập nhật hồ sơ',
  ...overrides,
});

test('update bumps the version, returns no personal data and keeps the version when nothing changed', async () => {
  as('Owner');

  const same = await tenantsApi.update(propertyId, an, update());
  expect(same).toEqual({ id: an, propertyId, version: 1 });

  const changed = await tenantsApi.update(
    propertyId,
    an,
    update({ fullName: 'Nguyễn Văn Bình' }),
  );
  expect(changed.version).toBe(2);
  expect((await tenantsApi.detail(propertyId, an)).fullName).toBe(
    'Nguyễn Văn Bình',
  );

  await expect(
    tenantsApi.update(propertyId, an, update({ version: 1 })),
  ).rejects.toMatchObject({ status: 409, code: 'concurrency_conflict' });
});

test('update frees the old document number and rejects a number held by another Tenant', async () => {
  as('Owner');
  const other = mockTenants.find(
    (tenant) => tenant.id !== an && tenant.identityDocument,
  );

  if (other?.identityDocument)
    await expect(
      tenantsApi.update(
        propertyId,
        an,
        update({
          identityDocument: {
            type: 'CCCD',
            number: other.identityDocument.number,
            issueDate: '',
            issuePlace: '',
          },
        }),
      ),
    ).rejects.toMatchObject({ status: 409, code: 'duplicate_resource' });

  await tenantsApi.update(propertyId, an, update({ identityDocument: null }));
  expect(
    (await tenantsApi.search(propertyId, { documentNumber: '079099000123' }))
      .totalCount,
  ).toBe(0);
});

test('update without tenant.sensitive.read keeps stored values and rejects new ones', async () => {
  mockRoles
    .find((role) => role.name === 'Manager')!
    .capabilities.push('tenant.manage');
  as('Manager');

  await expect(
    tenantsApi.update(propertyId, an, update()),
  ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
  await tenantsApi.update(
    propertyId,
    an,
    update({ fullName: 'Tên mới', dateOfBirth: '', identityDocument: null }),
  );

  as('Owner');
  const stored = await tenantsApi.detail(propertyId, an);
  expect(stored.fullName).toBe('Tên mới');
  expect(stored.identityDocument?.number).toBe('079099000123');
  expect(stored.dateOfBirth).toBe('1999-04-01');
});

test('update is hidden for a Tenant at another Property', async () => {
  as('Owner');

  await expect(
    tenantsApi.update(propertyId, hidden, update()),
  ).rejects.toMatchObject({ status: 404, code: 'resource_not_found' });
});

const second = fixtureIds.propertyB;
const phuc = '60000000-0000-4000-8000-000000000003';

test('the scope search is Owner only, needs a criterion and sees every Property', async () => {
  as('Manager');
  await expect(
    tenantsApi.searchScope({ fullName: 'phuc' }),
  ).rejects.toMatchObject({ status: 403, code: 'forbidden' });

  as('Owner');
  await expect(tenantsApi.searchScope({})).rejects.toBeDefined();
  // Listing what is not linked to a Property needs no criterion.
  const linkable = await tenantsApi.searchScope({
    notLinkedToPropertyId: propertyId,
  });
  expect(linkable.items.map((item) => item.id)).toEqual([phuc]);
  const found = await tenantsApi.searchScope({ fullName: 'phuc' });
  expect(found.items.map((item) => item.id)).toEqual([phuc]);
  expect(Object.keys(found.items[0]).sort()).toEqual([
    'fullName',
    'id',
    'phone',
    'status',
    'version',
  ]);
});

test('link is Owner only, moves the version and makes the profile shared', async () => {
  as('Manager');
  await expect(tenantsApi.link(propertyId, phuc, 1)).rejects.toMatchObject({
    status: 403,
  });

  as('Owner');
  await expect(tenantsApi.link(propertyId, phuc, 9)).rejects.toMatchObject({
    status: 409,
    code: 'concurrency_conflict',
  });
  const linked = await tenantsApi.link(propertyId, phuc, 1);
  expect(linked).toEqual({ id: phuc, propertyId, version: 2 });
  await expect(tenantsApi.link(propertyId, phuc, 2)).rejects.toMatchObject({
    status: 409,
    code: 'lifecycle_conflict',
  });

  const detail = await tenantsApi.detail(propertyId, phuc);
  expect(detail.shared).toBe(true);
  expect((await tenantsApi.detail(propertyId, an)).shared).toBe(false);
});

test('end-link hides the Tenant there, keeps it shared and keeps the last link', async () => {
  as('Owner');
  await expect(
    tenantsApi.endLink(propertyId, an, { version: 1 }),
  ).rejects.toMatchObject({ status: 409, code: 'lifecycle_conflict' });

  await tenantsApi.link(propertyId, phuc, 1);
  const ended = await tenantsApi.endLink(propertyId, phuc, {
    version: 2,
    reason: 'Chuyển đi',
  });
  expect(ended.version).toBe(3);
  await expect(tenantsApi.detail(propertyId, phuc)).rejects.toMatchObject({
    status: 404,
  });
  expect(mockTenants.find((tenant) => tenant.id === phuc)?.propertyIds).toEqual(
    [second],
  );
  await expect(
    tenantsApi.endLink(propertyId, phuc, { version: 3 }),
  ).rejects.toMatchObject({ status: 404 });
});

test('a shared profile can be updated by the Owner only', async () => {
  as('Owner');
  await tenantsApi.link(second, an, 1);

  mockRoles
    .find((role) => role.name === 'Manager')!
    .capabilities.push('tenant.manage');
  as('Manager');
  await expect(
    tenantsApi.update(propertyId, an, update({ version: 2 })),
  ).rejects.toMatchObject({ status: 403, code: 'forbidden' });

  as('Owner');
  await expect(
    tenantsApi.update(propertyId, an, update({ version: 2 })),
  ).resolves.toMatchObject({ id: an });
});

const pngFile = (name = 'front.png') =>
  new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])],
    name,
    { type: 'image/png' },
  );

test('a file is stored under a side, listed on the detail and downloaded back', async () => {
  as('Owner');

  const stored = await tenantsApi.uploadAttachment(
    propertyId,
    an,
    'front',
    pngFile(),
    1,
  );
  expect(stored).toEqual({ id: an, propertyId, version: 2 });

  const detail = await tenantsApi.detail(propertyId, an);
  expect(detail.attachments).toEqual([
    { side: 'front', contentType: 'image/png', size: 11 },
  ]);
  const data = await tenantsApi.downloadAttachment(propertyId, an, 'front');
  // The test DOM decodes the body as text, so only the type is exact.
  expect(data.size).toBeGreaterThan(0);
  expect(data.type).toBe('image/png');
});

test('an unsupported file, a stale version and a missing document are rejected', async () => {
  as('Owner');
  const text = new File(['<html>'], 'page.png', { type: 'image/png' });

  await expect(
    tenantsApi.uploadAttachment(propertyId, an, 'front', text, 1),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    tenantsApi.uploadAttachment(propertyId, an, 'front', pngFile(), 9),
  ).rejects.toMatchObject({ status: 409, code: 'concurrency_conflict' });
  // Tenant 2 has no identity document.
  await expect(
    tenantsApi.uploadAttachment(
      propertyId,
      '60000000-0000-4000-8000-000000000002',
      'back',
      pngFile(),
      1,
    ),
  ).rejects.toMatchObject({ status: 409, code: 'lifecycle_conflict' });
  expect((await tenantsApi.detail(propertyId, an)).attachments).toEqual([]);
});

test('removing a side deletes it, and a missing side is not found', async () => {
  as('Owner');
  await tenantsApi.uploadAttachment(propertyId, an, 'back', pngFile(), 1);

  const removed = await tenantsApi.removeAttachment(propertyId, an, 'back', 2);
  expect(removed.version).toBe(3);
  await expect(
    tenantsApi.removeAttachment(propertyId, an, 'back', 3),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    tenantsApi.downloadAttachment(propertyId, an, 'back'),
  ).rejects.toMatchObject({ status: 404 });
});

test('files need tenant.sensitive.read, are omitted without it and end with the document', async () => {
  as('Owner');
  await tenantsApi.uploadAttachment(propertyId, an, 'front', pngFile(), 1);

  mockRoles
    .find((role) => role.name === 'Manager')!
    .capabilities.push('tenant.manage');
  as('Manager');
  expect('attachments' in (await tenantsApi.detail(propertyId, an))).toBe(
    false,
  );
  await expect(
    tenantsApi.downloadAttachment(propertyId, an, 'front'),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    tenantsApi.uploadAttachment(propertyId, an, 'back', pngFile(), 2),
  ).rejects.toMatchObject({ status: 403 });

  as('Owner');
  await tenantsApi.update(
    propertyId,
    an,
    update({ version: 2, identityDocument: null }),
  );
  expect((await tenantsApi.detail(propertyId, an)).attachments).toEqual([]);
});
