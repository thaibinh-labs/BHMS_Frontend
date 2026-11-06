import { locales, type Language } from './language';

export const formatRent = (amount: string, language: Language) =>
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

/** Validated Room area is bounded to 99,999,999.99; Number is used for display only. */
export const formatArea = (area: string, language: Language) =>
  formatNumber(Number(area), language, {
    minimumFractionDigits: Math.min(area.split('.')[1]?.length ?? 0, 2),
    maximumFractionDigits: 2,
  });
