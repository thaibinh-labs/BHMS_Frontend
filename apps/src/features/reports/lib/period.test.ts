// @vitest-environment node
import { periodRange } from './period';

const base = { from: '', to: '' };

test('named periods end today or at the end of the month', () => {
  expect(periodRange({ ...base, period: 'this-month' }, '2026-12-10')).toEqual({
    from: '2026-12-01',
    to: '2026-12-10',
  });
  expect(periodRange({ ...base, period: 'last-month' }, '2026-03-10')).toEqual({
    from: '2026-02-01',
    to: '2026-02-28',
  });
  expect(periodRange({ ...base, period: '3-months' }, '2026-01-15')).toEqual({
    from: '2025-11-01',
    to: '2026-01-15',
  });
});

test('a custom range needs both days in order', () => {
  expect(
    periodRange({ period: 'custom', from: '', to: '' }, '2026-12-10'),
  ).toBeNull();
  expect(
    periodRange(
      { period: 'custom', from: '2026-12-05', to: '2026-12-01' },
      '2026-12-10',
    ),
  ).toBeNull();
  expect(
    periodRange(
      { period: 'custom', from: '2026-12-01', to: '2026-12-05' },
      '2026-12-10',
    ),
  ).toEqual({ from: '2026-12-01', to: '2026-12-05' });
});
