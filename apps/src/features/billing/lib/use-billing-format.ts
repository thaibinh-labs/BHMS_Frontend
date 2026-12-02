import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage } from '@/lib/i18n/instance';
import { locales } from '@/lib/i18n/language';

/** Meter indexes, calendar days and recorded instants, in the business calendar. */
export const useBillingFormat = () => {
  const language = useLanguage();

  return {
    /** Indexes arrive as digit strings; BigInt keeps a large one exact. */
    reading: (value: string) =>
      new Intl.NumberFormat(locales[language]).format(BigInt(value)),
    date: (value: string) =>
      formatDateTime(`${value}T00:00:00Z`, language, {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }),
    /** Two calendar days as one range, with the shared month and year written once. */
    range: (from: string, to: string) =>
      new Intl.DateTimeFormat(locales[language], {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).formatRange(
        new Date(`${from}T00:00:00Z`),
        new Date(`${to}T00:00:00Z`),
      ),
    instant: (value: string) =>
      formatDateTime(value, language, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Ho_Chi_Minh',
      }),
  };
};
