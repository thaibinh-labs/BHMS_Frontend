import { businessTimeZone } from '../business-date';

import { locales, type Language } from './language';

export const formatMoney = (amount: string, language: Language) =>
  new Intl.NumberFormat(locales[language], {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(BigInt(amount));

export const formatNumber = (
  value: number,
  language: Language,
  options?: Intl.NumberFormatOptions,
) => new Intl.NumberFormat(locales[language], options).format(value);

export const formatDateTime = (
  value: string | number | Date,
  language: Language,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(locales[language], options).format(new Date(value));

const clockParts = (
  value: string | number | Date,
  timeZone: string,
  seconds: boolean,
) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: seconds ? '2-digit' : undefined,
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? '';

  return {
    day: `${part('day')}/${part('month')}/${part('year')}`,
    time: [part('hour'), part('minute'), seconds ? part('second') : undefined]
      .filter(Boolean)
      .join(':'),
  };
};

/** A calendar day (`YYYY-MM-DD`) or an instant as `dd/MM/yyyy`, the same in every language. */
export const formatDay = (value: string, timeZone = 'UTC') =>
  clockParts(
    value.length === 10 ? `${value}T00:00:00Z` : value,
    timeZone,
    false,
  ).day;

/** An instant as `dd/MM/yyyy HH:mm` in the business time zone. */
export const formatInstant = (
  value: string | number | Date,
  { seconds = false, timeZone = businessTimeZone } = {},
) => {
  const { day, time } = clockParts(value, timeZone, seconds);

  return `${day} ${time}`;
};

/** Validated Room area is bounded to 99,999,999.99; Number is used for display only. */
export const formatArea = (area: string, language: Language) =>
  formatNumber(Number(area), language, {
    minimumFractionDigits: Math.min(area.split('.')[1]?.length ?? 0, 2),
    maximumFractionDigits: 2,
  });

const compactUnits = [
  { size: 1_000_000_000n, label: 'tỷ' },
  { size: 1_000_000n, label: 'tr' },
  { size: 1_000n, label: 'k' },
] as const;

/**
 * Money as a short figure for a tile or an axis: `142,5 tr`, `1,2 tỷ`, `850 k`. The units are
 * the Vietnamese ones in every language; only the decimal separator follows the language.
 * One decimal, rounded half up on the digit string, so no precision is lost on the way. A value
 * that rounds up to 1,000 of its unit moves to the next unit (`999.950` is `1 tr`, not `1.000 k`).
 * Show the exact amount with `formatMoney` in a tooltip and `aria-label`.
 */
export const formatVndCompact = (amount: string, language: Language) => {
  const value = BigInt(amount);
  const magnitude = value < 0n ? -value : value;
  const sign = value < 0n ? -1 : 1;
  const unitIndex = compactUnits.findIndex(({ size }) => magnitude >= size);
  if (unitIndex === -1) return formatNumber(Number(value), language);

  const tenths = (index: number) => {
    const { size } = compactUnits[index];

    return (magnitude * 10n + size / 2n) / size;
  };

  const promote = unitIndex > 0 && tenths(unitIndex) >= 10_000n;
  const index = promote ? unitIndex - 1 : unitIndex;

  return `${formatNumber((sign * Number(tenths(index))) / 10, language, {
    maximumFractionDigits: 1,
  })} ${compactUnits[index].label}`;
};

/**
 * A money digit string as a number for chart geometry only, or `null` when it is not a safe
 * integer. A bar for `null` is left out; the label, tooltip and table still show the string.
 */
export const toChartNumber = (amount: string) => {
  const value = Number(amount);

  return /^-?\d+$/.test(amount) && Number.isSafeInteger(value) ? value : null;
};
