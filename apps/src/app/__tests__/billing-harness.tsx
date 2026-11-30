// Shared setup for the billing page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  mockServices,
  resetBillingFixtures,
  type StoredService,
  type StoredVersion,
} from '@/testing/mocks/billing-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { renderAppRoute } from '@/testing/render-app-route';
import { userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const P = fixtureIds.propertyA;

export const services = `/app/billing/services?propertyId=${P}`;

export const serviceId = '90000000-0000-4000-8000-000000000001';
export const seriesId = '90000000-0000-4000-8000-000000000011';

export let unmount: (() => void) | undefined;

setupWorkflowTests('meter-service');

beforeEach(() => {
  resetAccessFixtures();
  resetBillingFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
  server.events.removeAllListeners();
});

export const mount = async (path = services, account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  unmount = view.unmount;

  return { router: view.router, user: userEvent.setup() };
};

/** An electricity service with one default arrears series and the given prices. */
export const seedElectricity = (
  versions: Partial<StoredVersion>[] = [],
  overrides: Partial<StoredService> = {},
) => {
  const service: StoredService = {
    id: serviceId,
    propertyId: P,
    code: 'DIEN',
    name: 'Điện',
    category: 'electricity',
    version: 1,
    series: [
      {
        id: seriesId,
        name: 'Giá chung',
        timing: 'arrears',
        isDefault: true,
        version: 1,
        versions: versions.map((version, index) => ({
          id: `90000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
          startMonth: '2026-01',
          method: 'metered_room',
          unitPrice: 3500,
          fixedAmount: null,
          note: null,
          status: 'active',
          version: 1,
          ...version,
        })),
      },
    ],
    ...overrides,
  };
  mockServices.push(service);

  return service;
};
