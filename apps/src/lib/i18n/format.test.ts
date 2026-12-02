import { formatDay, formatInstant } from './format';

describe('date formats', () => {
  test('a calendar day is dd/MM/yyyy and never shifts with the time zone', () => {
    expect(formatDay('2026-12-01')).toBe('01/12/2026');
    expect(formatDay('2026-01-31', 'Asia/Ho_Chi_Minh')).toBe('31/01/2026');
  });

  test('an instant is shown in the business time zone', () => {
    expect(formatInstant('2026-11-30T17:30:00Z')).toBe('01/12/2026 00:30');
    expect(formatInstant('2026-11-30T17:30:05Z', { seconds: true })).toBe(
      '01/12/2026 00:30:05',
    );
    expect(formatDay('2026-11-30T17:30:00Z', 'Asia/Ho_Chi_Minh')).toBe(
      '01/12/2026',
    );
  });
});
