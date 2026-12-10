// Shared setup for the invoice page tests. Vitest loads modules per test file, so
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
import {
  mockInvoices,
  mockPayments,
  resetInvoiceFixtures,
  type StoredInvoice,
  type StoredPayment,
} from '@/testing/mocks/invoice-handlers';
import { server } from '@/testing/mocks/server';
import { resetTenantFixtures } from '@/testing/mocks/tenant-handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const P = fixtureIds.propertyA;

export const list = `/app/invoices?propertyId=${P}`;
export const payments = `/app/invoices/payments?propertyId=${P}`;

export let unmount: (() => void) | undefined;

setupWorkflowTests('invoice-payment-debt');

beforeEach(() => {
  resetAccessFixtures();
  resetTenantFixtures();
  resetContractFixtures();
  resetInvoiceFixtures();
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

const roomId = '50000000-0000-4000-8000-000000000001';

/** An active Contract of Room 101 or another Room, held by a seeded Tenant. */
export const seedContract = (
  index: number,
  overrides: Partial<(typeof mockContracts)[number]> = {},
) => {
  const room = {
    id: `${roomId.slice(0, -1)}${index}`,
    propertyId: P,
    code: `10${index}`,
    typeLabel: 'Standard',
    area: null,
    currentRentalAmount: '3000000',
    capacity: 2,
    buildingId: null,
    floorId: null,
    status: 'occupied' as const,
    version: 1,
  };
  mockRooms.push(room);
  const holderId = '60000000-0000-4000-8000-000000000001';
  const contract = {
    id: `70000000-0000-4000-8000-00000000000${index}`,
    propertyId: P,
    code: `HD-TRO01-000${index}`,
    status: 'active' as const,
    version: 1,
    createdAt: '2026-11-22T03:00:00Z',
    roomId: room.id,
    startDate: '2026-11-01',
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

export const seedInvoice = (overrides: Partial<StoredInvoice> = {}) => {
  const invoice: StoredInvoice = {
    id: crypto.randomUUID(),
    propertyId: P,
    code: 'INV-TRO01-1',
    contractId: '70000000-0000-4000-8000-000000000001',
    contractCode: 'HD-TRO01-0001',
    roomId,
    roomCode: '101',
    month: '2026-11',
    status: 'issued',
    recipientName: 'Nguyễn Văn An',
    isSettlement: false,
    issueDate: '2026-11-05',
    dueDate: '2026-11-10',
    total: 3000000,
    paid: 1000000,
    settlementStatus: 'partially_paid',
    version: 1,
    ...overrides,
  };
  mockInvoices.push(invoice);

  return invoice;
};

export const seedPayment = (overrides: Partial<StoredPayment> = {}) => {
  const payment: StoredPayment = {
    id: crypto.randomUUID(),
    propertyId: P,
    code: `PAY-TRO01-${mockPayments.length + 1}`,
    contractId: '70000000-0000-4000-8000-000000000001',
    contractCode: 'HD-TRO01-0001',
    amount: 3000000,
    paymentDate: '2026-11-20',
    method: 'cash',
    reference: null,
    note: null,
    version: 1,
    allocations: [],
    ...overrides,
  };
  mockPayments.push(payment);

  return payment;
};
