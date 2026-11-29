import { http, HttpResponse } from 'msw';

import { accessApi } from '@/features/access/api/access';
import { translate } from '@/lib/i18n/instance';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockAccess,
  mockAccounts,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';

import {
  changeOwnPasswordSchema,
  createUserAccountSchema,
  usersApi,
  type CreateUserAccount,
} from './users';

const owner = fixtureActors.Owner.id;
const manager = fixtureActors.Manager.id;

const input = (): CreateUserAccount => ({
  profile: { loginIdentifier: 'new-user@example.com', displayName: 'New user' },
  credentials: { initialPassword: 'transient-secret' },
  access: {
    isGlobalOwner: false,
    assignments: [
      {
        propertyId: fixtureIds.propertyA,
        roleId: fixtureIds.localRole,
        extraCapabilities: [],
      },
    ],
  },
  reason: 'Onboarding',
});

const signIn = (account = 'owner') =>
  createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });

beforeEach(() => {
  resetAccessFixtures();
  resetMockSession();
  tokenStore.clear();
});

afterEach(() => tokenStore.clear());

test('global directory retains the released endpoint, search, pagination, and response contract', async () => {
  await signIn();
  const requests: URL[] = [];
  const response = {
    items: [
      {
        id: manager,
        displayName: 'Manager',
        isActive: true,
        isGlobalOwner: false,
      },
    ],
    totalCount: 21,
    page: 2,
    pageSize: 20,
  };
  server.use(
    http.get('*/api/v1/users', ({ request }) => {
      requests.push(new URL(request.url));

      return HttpResponse.json(response);
    }),
  );
  expect(
    await usersApi.list({ search: 'Manager', page: 2, pageSize: 20 }),
  ).toEqual(response);
  expect(requests).toHaveLength(1);
  expect(Object.fromEntries(requests[0].searchParams)).toEqual({
    search: 'Manager',
    page: '2',
    pageSize: '20',
  });
});

test('global directory rejects malformed account-list responses safely', async () => {
  await signIn();
  server.use(
    http.get('*/api/v1/users', () =>
      HttpResponse.json({
        items: [{ id: 'invalid', displayName: 'private-response' }],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      }),
    ),
  );
  await expect(usersApi.list({ page: 1, pageSize: 20 })).rejects.toEqual({
    kind: 'unexpected',
    status: null,
    code: 'invalid_response',
    title: translate('common:invalidResponseData'),
    fieldErrors: {},
  });
});

test('account text rejects controls before trimming, while surrounding spaces are normalized', () => {
  const normal = input();
  normal.profile.displayName = '  New user  ';
  expect(createUserAccountSchema.parse(normal).profile.displayName).toBe(
    'New user',
  );

  for (const value of ['\nNew user', 'New user\t', 'New\u0085user']) {
    expect(
      createUserAccountSchema.safeParse({
        ...normal,
        profile: { ...normal.profile, displayName: value },
      }).success,
    ).toBe(false);
  }
});

test('creates atomically, reads nullable legacy metadata, and never stores submitted secrets', async () => {
  await signIn();
  expect(await usersApi.detail(manager)).toMatchObject({
    createdAtUtc: null,
    createdByUserId: null,
  });
  const created = await usersApi.create(input());
  expect(created).toMatchObject({
    loginIdentifier: 'new-user@example.com',
    isActive: true,
    isGlobalOwner: false,
    createdByUserId: owner,
  });
  expect(created.createdAtUtc).toBeTruthy();
  expect(await usersApi.detail(created.id)).toEqual(created);
  expect(JSON.stringify({ mockAccounts, mockAccess })).not.toContain(
    'transient-secret',
  );
  expect(mockAccounts[created.id]).not.toHaveProperty('reason');
  await expect(usersApi.create(input())).rejects.toMatchObject({
    status: 409,
    code: 'duplicate_resource',
  });
});

test('rejects invalid onboarding before creating any profile or access state', async () => {
  await signIn();
  const before = structuredClone({ mockAccounts, mockAccess });
  const bad = input();
  bad.access.assignments.push({
    propertyId: fixtureIds.propertyB,
    roleId: fixtureIds.localRole,
    extraCapabilities: [],
  });
  await expect(usersApi.create(bad)).rejects.toMatchObject({
    kind: 'validation',
    status: 400,
  });
  expect({ mockAccounts, mockAccess }).toEqual(before);
});

test('profile updates advance the revision without invalidating the current session', async () => {
  await signIn();
  const before = await usersApi.detail(owner);
  const updated = await usersApi.update(owner, {
    accessVersion: before.accessVersion,
    displayName: 'Updated owner',
    reason: 'Correction',
  });
  expect(updated.accessVersion).not.toBe(before.accessVersion);
  expect(await createHttpSessionPort().getCurrentActor()).toMatchObject({
    displayName: 'Updated owner',
    accessVersion: updated.accessVersion,
  });
  await expect(
    usersApi.update(owner, {
      accessVersion: before.accessVersion,
      displayName: 'Stale',
      reason: 'Correction',
    }),
  ).rejects.toMatchObject({ status: 409, code: 'concurrency_conflict' });
});

test('status and reset commands preserve inactive targets and require readable reactivation', async () => {
  await signIn();
  const before = await usersApi.detail(manager);
  const inactive = await usersApi.setStatus(manager, false, {
    accessVersion: before.accessVersion,
    reason: 'Pause',
  });
  expect(inactive.assignments).toEqual(before.assignments);
  const reset = await usersApi.resetPassword(manager, {
    accessVersion: inactive.accessVersion,
    newPassword: 'another-transient-secret',
    reason: 'Reset',
  });
  expect(reset.isActive).toBe(false);
  mockAccess[manager].assignments = [];
  await expect(
    usersApi.setStatus(manager, true, {
      accessVersion: reset.accessVersion,
      reason: 'Resume',
    }),
  ).rejects.toMatchObject({ status: 409, code: 'lifecycle_conflict' });
  mockAccess[manager].assignments = before.assignments;
  expect(
    (
      await usersApi.setStatus(manager, true, {
        accessVersion: reset.accessVersion,
        reason: 'Resume',
      })
    ).isActive,
  ).toBe(true);
});

test('self status/reset are forbidden and Property delegates cannot administer accounts', async () => {
  await signIn();
  const revision = mockAccess[owner].accessVersion;
  await expect(
    usersApi.setStatus(owner, false, {
      accessVersion: revision,
      reason: 'Pause',
    }),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    usersApi.resetPassword(owner, {
      accessVersion: revision,
      reason: 'Reset',
      newPassword: 'temporary',
    }),
  ).rejects.toMatchObject({ status: 403 });
  await signIn('delegate');
  await expect(usersApi.detail(manager)).rejects.toMatchObject({ status: 403 });
  await expect(usersApi.create(input())).rejects.toMatchObject({ status: 403 });
});

test('own password validates the current secret, returns 204, and invalidates the mock session', async () => {
  await signIn('manager');
  const revision = mockAccess[manager].accessVersion;
  await expect(
    usersApi.changePassword({
      accessVersion: revision,
      currentPassword: 'wrong',
      newPassword: 'replacement',
    }),
  ).rejects.toMatchObject({
    status: 400,
    fieldErrors: { currentPassword: expect.any(Array) },
  });
  await expect(
    usersApi.changePassword({
      accessVersion: revision,
      currentPassword: 'demo',
      newPassword: 'replacement',
    }),
  ).resolves.toBeUndefined();
  await expect(createHttpSessionPort().getCurrentActor()).rejects.toMatchObject(
    { status: 401 },
  );
  expect(tokenStore.read()).toBeNull();
  expect(
    changeOwnPasswordSchema.parse({
      accessVersion: revision,
      currentPassword: ' demo ',
      newPassword: ' replacement ',
    }).newPassword,
  ).toBe(' replacement ');
});

test('role deactivation removes memberships AND grants; reactivation restores the definition only', async () => {
  await signIn();
  const access = await accessApi.user(manager);
  await accessApi.writeUser(manager, {
    ...access,
    assignments: access.assignments.map((assignment) =>
      assignment.propertyId === fixtureIds.propertyA
        ? {
            ...assignment,
            roleId: fixtureIds.localRole,
            extraCapabilities: ['audit.read'],
          }
        : assignment,
    ),
  });
  const local = mockRoles.find((role) => role.id === fixtureIds.localRole)!;
  const disabled = await accessApi.writeRole(fixtureIds.propertyA, local.id, {
    version: local.version,
    isActive: false,
    capabilities: local.capabilities,
  });
  expect(
    mockAccess[manager].assignments.map((assignment) => assignment.propertyId),
  ).toEqual([fixtureIds.propertyB]);
  const revision = mockAccess[manager].accessVersion;
  await accessApi.writeRole(fixtureIds.propertyA, local.id, {
    version: disabled.version,
    isActive: true,
    capabilities: disabled.capabilities,
  });
  expect(mockAccess[manager].accessVersion).toBe(revision);
  expect(
    mockAccess[manager].assignments.map((assignment) => assignment.propertyId),
  ).toEqual([fixtureIds.propertyB]);
});

test('role updates require readability somewhere; individual membership writes require it at that Property', async () => {
  await signIn();
  const local = mockRoles.find((role) => role.id === fixtureIds.localRole)!;
  mockAccess[manager].assignments[0].roleId = local.id;
  await accessApi.writeRole(fixtureIds.propertyA, local.id, {
    version: local.version,
    isActive: true,
    capabilities: [],
  });
  const access = mockAccess[manager];
  await expect(
    accessApi.writeMember(fixtureIds.propertyA, manager, {
      accessVersion: access.accessVersion,
      roleId: local.id,
      extraCapabilities: [],
    }),
  ).rejects.toMatchObject({ status: 400 });
});
