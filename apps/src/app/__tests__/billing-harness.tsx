// Shared setup for the billing page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { businessToday } from '@/lib/business-date';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRooms,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  mockCharges,
  mockMeters,
  mockPeriods,
  mockServices,
  resetBillingFixtures,
  type StoredChargeLine,
  type StoredContractCharges,
  type StoredMeter,
  type StoredPeriod,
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

export const roomId = '50000000-0000-4000-8000-000000000001';

export const seedRoom = (code = '101', id = roomId) => {
  mockRooms.push({
    id,
    propertyId: P,
    code,
    typeLabel: 'Standard',
    area: null,
    currentRentalAmount: '3000000',
    capacity: 2,
    buildingId: null,
    floorId: null,
    status: 'available',
    version: 1,
  });

  return id;
};

export const meterId = '91000000-0000-4000-8000-000000000001';

/** An active electricity Meter on the seeded Room with its initial reading. */
export const seedMeter = (overrides: Partial<StoredMeter> = {}) => {
  const meter: StoredMeter = {
    id: meterId,
    propertyId: P,
    roomId,
    code: '101-D',
    serial: null,
    note: null,
    utility: 'electricity',
    status: 'active',
    replacesMeterId: null,
    replacedByMeterId: null,
    readings: [
      {
        id: '92000000-0000-4000-8000-000000000001',
        context: 'initial',
        readingDate: '2026-01-01',
        value: 100,
        status: 'official',
        recordedAt: '2026-01-01T03:00:00Z',
      },
    ],
    version: 1,
    ...overrides,
  };
  mockMeters.push(meter);

  return meter;
};

const shiftMonth = (month: string, delta: number) => {
  const [year, number] = month.split('-').map(Number);
  const index = year! * 12 + number! - 1 + delta;

  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

const lastDay = (month: string) => {
  const [year, number] = month.split('-').map(Number);

  return new Date(Date.UTC(year!, number!, 0)).toISOString().slice(0, 10);
};

export const thisMonth = () => businessToday().slice(0, 7);

export const periodId = '93000000-0000-4000-8000-000000000001';

/** An open period of a month relative to this one; last month's window is always open. */
export const seedPeriod = (
  offset = -1,
  overrides: Partial<StoredPeriod> = {},
) => {
  const month = shiftMonth(thisMonth(), offset);
  const period: StoredPeriod = {
    id: periodId,
    propertyId: P,
    code: month,
    startDate: `${month}-01`,
    endDate: lastDay(month),
    status: 'open',
    version: 1,
    ...overrides,
  };
  mockPeriods.push(period);

  return period;
};

export const contractId = '70000000-0000-4000-8000-000000000001';

/** A charge line with the fields the preview does not need set to plain defaults. */
export const chargeLine = (
  overrides: Partial<StoredChargeLine> = {},
): StoredChargeLine => ({
  serviceId: serviceId,
  serviceCode: 'DIEN',
  seriesId,
  versionId: '90000000-0000-4000-8000-000000000100',
  method: 'metered_room',
  quantity: 45,
  unitPrice: 3500,
  fixedAmount: null,
  amount: 157500,
  chargeableDays: 30,
  daysInMonth: 30,
  occupantDays: 30,
  explanation: '45 kWh × 3.500 đ',
  segments: [],
  ...overrides,
});

/** One Contract of Room 101 in the seeded period's charges. */
export const seedCharges = (overrides: Partial<StoredContractCharges> = {}) => {
  const contract: StoredContractCharges = {
    contractId,
    contractCode: 'HD-TRO01-0001',
    roomId,
    roomCode: '101',
    actualEndDate: null,
    finalized: false,
    charges: [chargeLine()],
    blockers: [],
    usages: [],
    ...overrides,
  };
  (mockCharges[periodId] ??= []).push(contract);

  return contract;
};
