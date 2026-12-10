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
