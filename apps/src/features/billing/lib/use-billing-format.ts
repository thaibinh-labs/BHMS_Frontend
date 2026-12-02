import { formatDay, formatInstant } from '@/lib/i18n/format';
import { useLanguage } from '@/lib/i18n/instance';
import { locales } from '@/lib/i18n/language';

/** Meter indexes, calendar days and recorded instants, in the business calendar. */
export const useBillingFormat = () => {
  const language = useLanguage();

  return {
    /** Indexes arrive as digit strings; BigInt keeps a large one exact. */
    reading: (value: string) =>
      new Intl.NumberFormat(locales[language]).format(BigInt(value)),
    date: (value: string) => formatDay(value),
    range: (from: string, to: string) =>
      `${formatDay(from)} – ${formatDay(to)}`,
    instant: (value: string) => formatInstant(value),
  };
};
