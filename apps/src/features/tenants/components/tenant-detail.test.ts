// @vitest-environment node
import { ageOn, tenantInitials } from './tenant-detail';

test('initials come from the given name at the end of a Vietnamese name', () => {
  expect(tenantInitials('Nguyễn Thị Thanh Trúc')).toBe('TT');
  expect(tenantInitials('  an ')).toBe('A');
  expect(tenantInitials('đỗ hạnh')).toBe('ĐH');
});

test('age counts whole years up to the business day', () => {
  expect(ageOn('2004-01-23', '2026-11-17')).toBe(22);
  expect(ageOn('2004-11-17', '2026-11-17')).toBe(22);
  expect(ageOn('2004-11-18', '2026-11-17')).toBe(21);
  expect(ageOn('2004-02-29', '2026-02-28')).toBe(21);
});
