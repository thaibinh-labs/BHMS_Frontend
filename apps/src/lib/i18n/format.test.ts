// @vitest-environment node
import {
  formatDay,
  formatInstant,
  formatMoney,
  formatVndCompact,
  toChartNumber,
} from './format';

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

describe('formatVndCompact', () => {
  test.each([
    ['142500000', '142,5 tr'],
    ['1200000000', '1,2 tỷ'],
    ['850000', '850 k'],
    ['1500', '1,5 k'],
    ['1000', '1 k'],
    ['999', '999'],
    ['0', '0'],
    ['-142500000', '-142,5 tr'],
    ['-850000', '-850 k'],
    ['1000000000000', '1.000 tỷ'],
  ])('%s is %s', (amount, expected) => {
    expect(formatVndCompact(amount, 'vi')).toBe(expected);
  });

  test('rounds half up and moves to the next unit at 1,000', () => {
    expect(formatVndCompact('999949', 'vi')).toBe('999,9 k');
    expect(formatVndCompact('999950', 'vi')).toBe('1 tr');
    expect(formatVndCompact('999950000', 'vi')).toBe('1 tỷ');
    expect(formatVndCompact('142450000', 'vi')).toBe('142,5 tr');
  });

  test('keeps the Vietnamese units and follows the language separator', () => {
    expect(formatVndCompact('142500000', 'en')).toBe('142.5 tr');
  });

  test('does not lose precision beyond the safe integer range', () => {
    expect(formatVndCompact('9007199254740993123', 'vi')).toBe(
      '9.007.199.254,7 tỷ',
    );
  });

  test('rejects a value that is not a digit string', () => {
    expect(() => formatVndCompact('12.5', 'vi')).toThrow();
  });
});

describe('formatMoney as the exact tooltip value', () => {
  test('keeps every digit of an amount a number cannot hold', () => {
    expect(formatMoney('9007199254740993', 'vi')).toContain(
      '9.007.199.254.740.993',
    );
  });
});

describe('toChartNumber', () => {
  test('converts a safe integer for chart geometry', () => {
    expect(toChartNumber('142500000')).toBe(142_500_000);
    expect(toChartNumber('0')).toBe(0);
    expect(toChartNumber('-850000')).toBe(-850_000);
  });

  test('refuses an amount a number cannot hold exactly', () => {
    expect(toChartNumber('9007199254740993')).toBeNull();
    expect(toChartNumber('1e3')).toBeNull();
    expect(toChartNumber('')).toBeNull();
  });
});
