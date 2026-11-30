// Shared setup for the Tenant page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { resetTenantFixtures } from '@/testing/mocks/tenant-handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const P = fixtureIds.propertyA;

export const list = `/app/tenants?propertyId=${P}`;

export let unmount: (() => void) | undefined;

setupWorkflowTests('tenant-occupancy');

beforeEach(() => {
  resetAccessFixtures();
  // Tests grant Tenant write and sensitive-read authority explicitly.
  const manager = mockRoles.find((role) => role.name === 'Manager')!;
  manager.capabilities = manager.capabilities.filter(
    (key) => key !== 'tenant.manage' && key !== 'tenant.sensitive.read',
  );
  resetTenantFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
  // A request listener from one test must not read the bodies of the next test's requests.
  server.events.removeAllListeners();
});

export const mount = async (path = list, account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  unmount = view.unmount;

  return { router: view.router, user: userEvent.setup() };
};

export const table = () =>
  screen.findByRole('table', { name: 'Danh sách người thuê' });
