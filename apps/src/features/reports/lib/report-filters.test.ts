// @vitest-environment node
import {
  dashboardHref,
  parseReportFilters,
  reportHref,
  toReportFilterValues,
  type ReportFilterValues,
} from './report-filters';

const a = '10000000-0000-4000-8000-000000000001';
const b = '10000000-0000-4000-8000-000000000002';
const values = (
  patch: Partial<ReportFilterValues> = {},
): ReportFilterValues => ({
  properties: '',
  period: '',
  from: '',
  to: '',
  compare: '',
  ...patch,
});

test('an empty or malformed URL means every Property and this month', () => {
  expect(parseReportFilters(values())).toEqual({
    propertyIds: [],
    period: 'this-month',
    from: '',
    to: '',
    compare: false,
  });
  expect(
    parseReportFilters(values({ period: 'decade', properties: 'x,,y' })),
  ).toMatchObject({ propertyIds: [], period: 'this-month' });
});

test('Property ids are validated, deduplicated and sorted', () => {
  expect(
    parseReportFilters(values({ properties: `${b},nope,${a},${b}` }))
      .propertyIds,
  ).toEqual([a, b]);
});

test('a custom range is kept only for the custom period', () => {
  expect(
    parseReportFilters(
      values({ period: 'custom', from: '2026-11-01', to: 'bad' }),
    ),
  ).toMatchObject({ from: '2026-11-01', to: '' });
  expect(
    parseReportFilters(values({ period: 'last-month', from: '2026-11-01' }))
      .from,
  ).toBe('');
});

test('links carry the filter context and leave out empty fields', () => {
  const filters = parseReportFilters(
    values({ properties: a, period: '3-months', compare: 'true' }),
  );

  expect(dashboardHref(filters)).toBe(
    `/app?properties=${a}&period=3-months&compare=true`,
  );
  expect(reportHref('contracts', filters, { endingSoon: 'true' })).toBe(
    `/app/reports/contracts?properties=${a}&period=3-months&compare=true&endingSoon=true`,
  );
  expect(parseReportFilters(toReportFilterValues(filters))).toEqual(filters);
});
