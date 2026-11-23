import { formatDateTime, formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import { contractDuration } from './contract-dates';

/** Money, a calendar day and a recorded instant, in the business calendar of the app. */
export const useContractFormat = () => {
  const language = useLanguage();
  const t = useTranslate();

  return {
    money: (amount: string) => formatRent(amount, language),
    date: (value: string) =>
      formatDateTime(`${value}T00:00:00Z`, language, {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }),
    /** "1 năm 2 tháng 6 ngày"; null when a date is missing or reversed. */
    duration: (start: string, end: string) => {
      const span = contractDuration(start, end);
      if (!span) return null;

      return [
        span.years && t('contracts:durationYearsValue', { v0: span.years }),
        span.months && t('contracts:durationMonthsValue', { v0: span.months }),
        span.days && t('contracts:durationDaysValue', { v0: span.days }),
      ]
        .filter(Boolean)
        .join(' ');
    },
    instant: (value: string) =>
      formatDateTime(value, language, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Ho_Chi_Minh',
      }),
  };
};
