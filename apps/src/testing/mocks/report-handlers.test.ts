import { reportsApi } from '@/features/reports/api/reports';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import { fixtureIds, resetAccessFixtures } from './access-fixtures';
import { createReportHandlers, resetReportFixtures } from './report-handlers';
import { server } from './server';

const as = (role: FixtureRole) =>
  server.use(...createReportHandlers(() => role));

beforeEach(() => {
  resetAccessFixtures();
  resetReportFixtures();
});

test('the Owner sees every Property and the figures follow the Room counts', async () => {
  as('Owner');
  const summary = await reportsApi.operationalSummary({});

  expect(summary.propertyIds).toHaveLength(2);
  expect(summary.totals).toMatchObject({
    totalRooms: 18,
    occupiedRooms: 11,
    rentableRooms: 16,
    inactiveRooms: 2,
    pendingMoveInRooms: 1,
    activeContracts: 11,
  });
  expect(summary.totals.occupancyRate).toBe('68.75');
  expect(summary.properties.map((item) => item.code)).toEqual(['A', 'B']);
  expect(
    summary.properties.reduce((sum, item) => sum + item.figures.totalRooms, 0),
  ).toBe(summary.totals.totalRooms);
});

test('a selection narrows the scope and never widens it', async () => {
  as('Manager');
  const one = await reportsApi.operationalSummary({
    propertyIds: [fixtureIds.propertyB],
  });
  expect(one.propertyIds).toEqual([fixtureIds.propertyB]);

  const outside = await reportsApi.operationalSummary({
    propertyIds: ['99999999-0000-4000-8000-000000000001'],
  });
  expect(outside.propertyIds).toEqual([]);
  expect(outside.totals.totalRooms).toBe(0);
  expect(outside.totals.occupancyRate).toBe('0');
});

test('a Cashier gets 403 and no aggregate', async () => {
  as('CashierAccountant');

  await expect(reportsApi.operationalSummary({})).rejects.toMatchObject({
    kind: 'forbidden',
  });
  await expect(reportsApi.operationalRooms({})).rejects.toMatchObject({
    kind: 'forbidden',
  });
});

test('a drilldown total equals the summary figure it explains', async () => {
  as('Owner');
  const summary = await reportsApi.operationalSummary({});
  const rooms = await reportsApi.operationalRooms({ pageSize: 5 });
  const occupied = await reportsApi.operationalRooms({ status: 'occupied' });
  const ending = await reportsApi.operationalContracts({ endingSoon: true });
  const contracts = await reportsApi.operationalContracts({});
  const occupants = await reportsApi.operationalOccupants({});

  expect(rooms.totalCount).toBe(summary.totals.totalRooms);
  expect(rooms.items).toHaveLength(5);
  expect(occupied.totalCount).toBe(summary.totals.occupiedRooms);
  expect(ending.totalCount).toBe(summary.totals.contractsEndingSoon);
  expect(contracts.totalCount).toBe(summary.totals.activeContracts);
  expect(occupants.totalCount).toBe(summary.totals.currentOccupants);
});

test('contracts sort by Property, then planned end with no end last', async () => {
  as('Owner');
  const { items } = await reportsApi.operationalContracts({});
  const codes = items.map((item) => item.propertyCode);

  expect(codes).toEqual([...codes].sort());

  for (const code of new Set(codes)) {
    const ends = items
      .filter((item) => item.propertyCode === code)
      .map((item) => item.plannedEndDate);
    const dated = ends.filter((end) => end !== null);

    expect(ends.slice(0, dated.length)).toEqual([...dated].sort());
  }
});
