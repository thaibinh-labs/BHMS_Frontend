// @vitest-environment node
import { contractDuration, monthsOfRent } from './contract-dates';

test('a deposit of n months of rent is exact or absent', () => {
  expect(monthsOfRent('3.200.000', 2)).toBe('6400000');
  expect(monthsOfRent('3200000', 1)).toBe('3200000');
  expect(monthsOfRent('', 1)).toBeNull();
  expect(monthsOfRent('abc', 1)).toBeNull();
});

test('the duration is years, months and days with the end day counted', () => {
  expect(contractDuration('2026-11-01', '2027-10-31')).toEqual({
    years: 1,
    months: 0,
    days: 0,
  });
  expect(contractDuration('2026-11-11', '2028-01-16')).toEqual({
    years: 1,
    months: 2,
    days: 6,
  });
  expect(contractDuration('2026-12-01', '2026-12-10')).toEqual({
    years: 0,
    months: 0,
    days: 10,
  });
  expect(contractDuration('2026-12-01', '2026-11-30')).toBeNull();
  expect(contractDuration('2026-12-01', '')).toBeNull();
});
