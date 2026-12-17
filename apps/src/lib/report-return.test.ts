// @vitest-environment node
import { reportReturnPath, withReportReturn } from './report-return';

describe('report return path', () => {
  test('keeps the dashboard and report pages with their filters', () => {
    expect(reportReturnPath('/app/reports/debt?bucket=over_30&period=x')).toBe(
      '/app/reports/debt?bucket=over_30&period=x',
    );
    expect(reportReturnPath('/app?period=this-month')).toBe(
      '/app?period=this-month',
    );
  });

  test.each([
    null,
    '',
    '//evil.test/app',
    'https://evil.test/app/reports/debt',
    '/app/invoices?propertyId=1',
    '/app/reports/debt/../../users',
    '/app/reports/debt?returnTo=//evil.test',
    '/app/reports/debt\\evil',
  ])('rejects %s', (value) => {
    expect(reportReturnPath(value)).toBeNull();
  });

  test('round-trips through a record link', () => {
    const from = '/app/reports/debt?bucket=over_30&scope=all';
    const href = withReportReturn('/app/invoices/1?propertyId=p', from);

    expect(
      reportReturnPath(new URL(href, 'http://x').searchParams.get('returnTo')),
    ).toBe(from);
  });
});
