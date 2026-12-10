import { reportsApi } from '@/features/reports/api/reports';
import { businessToday } from '@/lib/business-date';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';

import { resetAccessFixtures } from './access-fixtures';
import { resetFinancialFixtures } from './financial-report-handlers';
import { resetMockSession } from './handlers';
import { resetReportFixtures } from './report-handlers';

const signIn = (account: string) =>
  createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });

const day = (offset: number) => {
  const date = new Date(`${businessToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);

  return date.toISOString().slice(0, 10);
};

beforeEach(() => {
  resetAccessFixtures();
  resetReportFixtures();
  resetFinancialFixtures();
  resetMockSession();
  tokenStore.clear();
});

const period = { from: day(-60), to: businessToday() };

test('a drilldown adds up to the figure it explains', async () => {
  await signIn('owner');
  const summary = await reportsApi.financialSummary(period);
  const rows = await reportsApi.revenueRows({
    ...period,
    kind: 'collected',
    pageSize: 100,
  });

  expect(
    rows.items
      .reduce((total, row) => total + BigInt(row.amount), 0n)
      .toString(),
  ).toBe(summary.totals.revenue.gross);
  const debt = await reportsApi.debtRows({ pageSize: 100 });
  expect(
    debt.items
      .reduce((total, row) => total + BigInt(row.outstanding), 0n)
      .toString(),
  ).toBe(summary.totals.debt.outstanding);
});

test('the debt buckets add up to the overdue amount', async () => {
  await signIn('owner');
  const { debt, overdue } = await reportsApi.debtBreakdown({});

  expect(
    (
      BigInt(overdue.days1To7) +
      BigInt(overdue.days8To30) +
      BigInt(overdue.over30Days)
    ).toString(),
  ).toBe(debt.overdue);
});

test('a comparison holds the previous period and its change', async () => {
  await signIn('owner');
  const summary = await reportsApi.financialSummary({
    ...period,
    compare: true,
  });

  expect(summary.previousPeriod?.to).toBe(day(-61));
  expect(summary.comparison?.gross.previous).toBeDefined();
});

test('the series ends with the current month and lists months oldest first', async () => {
  await signIn('owner');
  const series = await reportsApi.revenueSeries({ months: 6 });

  expect(series.months).toHaveLength(6);
  expect(series.months.at(-1)?.month).toBe(businessToday().slice(0, 7));
  expect(series.months.map((month) => month.month)).toEqual(
    [...series.months.map((month) => month.month)].sort(),
  );
});

test('a page says it is out of date when its records changed after the summary', async () => {
  await signIn('owner');
  const early = '2000-01-01T00:00:00Z';

  expect((await reportsApi.depositRows({ generatedAt: early })).outOfDate).toBe(
    true,
  );
  expect(
    (
      await reportsApi.depositRows({
        generatedAt: new Date(Date.now() + 60_000).toISOString(),
      })
    ).outOfDate,
  ).toBe(false);
});

test('a Cashier reads the financial figures', async () => {
  await signIn('cashier');
  const summary = await reportsApi.financialSummary(period);

  expect(summary.propertyIds.length).toBeGreaterThan(0);
});

test('a missing period is a validation error', async () => {
  await signIn('owner');

  await expect(
    reportsApi.revenueRows({ kind: 'collected' }),
  ).rejects.toMatchObject({ kind: 'validation' });
});
