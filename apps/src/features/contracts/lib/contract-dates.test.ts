import { monthsOfRent, wholeMonths } from './contract-dates';

test('counts whole months including the planned end day', () => {
  expect(wholeMonths('2026-12-01', '2027-11-30')).toBe(12);
  expect(wholeMonths('2026-12-15', '2027-06-14')).toBe(6);
  expect(wholeMonths('2026-12-01', '2027-11-29')).toBeNull();
  expect(wholeMonths('2026-12-01', '2026-11-30')).toBeNull();
  expect(wholeMonths('2026-12-01', '')).toBeNull();
});

test('a deposit of n months of rent is exact or absent', () => {
  expect(monthsOfRent('3.200.000', 2)).toBe('6400000');
  expect(monthsOfRent('3200000', 1)).toBe('3200000');
  expect(monthsOfRent('', 1)).toBeNull();
  expect(monthsOfRent('abc', 1)).toBeNull();
});
