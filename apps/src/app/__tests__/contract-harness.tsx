// Shared setup for the Contract page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRooms,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  mockContracts,
  resetContractFixtures,
} from '@/testing/mocks/contract-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { resetTenantFixtures } from '@/testing/mocks/tenant-handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const P = fixtureIds.propertyA;

export const list = `/app/contracts?propertyId=${P}`;

export const holderId = '60000000-0000-4000-8000-000000000001';

export let unmount: (() => void) | undefined;

setupWorkflowTests('contract-deposit');

beforeEach(() => {
  resetAccessFixtures();
  resetTenantFixtures();
  resetContractFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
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

export const seed = (
  overrides: Partial<(typeof mockContracts)[number]> = {},
) => {
  const room = {
    id: '50000000-0000-4000-8000-000000000001',
    propertyId: P,
    code: '101',
    typeLabel: 'Standard',
    area: null,
    currentRentalAmount: '3000000',
    capacity: 2,
    buildingId: null,
    floorId: null,
    status: 'available' as const,
    version: 1,
  };
  mockRooms.push(room);
  const contract = {
    id: '70000000-0000-4000-8000-000000000001',
    propertyId: P,
    code: 'HD-TRO01-0001',
    status: 'draft' as const,
    version: 1,
    createdAt: '2026-11-22T03:00:00Z',
    roomId: room.id,
    startDate: '2026-12-01',
    plannedEndDate: null,
    primaryContractHolderTenantId: holderId,
    holderTenantId: holderId,
    rentAmount: 3000000,
    billingDay: 5,
    chargeStartBasis: 'contract_start' as const,
    agreedDepositAmount: 3000000,
    textTerms: null,
    note: null,
    ...overrides,
  };
  mockContracts.push(contract);

  return contract;
};
