import { env } from '@/config/env';
import { tenantsApi } from '@/features/tenants/api/tenants';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import { fixtureIds, resetAccessFixtures } from './access-fixtures';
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
