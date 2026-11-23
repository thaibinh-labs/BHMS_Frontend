import { formatDateTime, formatRent } from '@/lib/i18n/format';
import { useLanguage } from '@/lib/i18n/instance';

/** Money, a calendar day and a recorded instant, in the business calendar of the app. */
export const useContractFormat = () => {
  const language = useLanguage();

  return {
    money: (amount: string) => formatRent(amount, language),
    date: (value: string) =>
      formatDateTime(`${value}T00:00:00Z`, language, {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }),
    instant: (value: string) =>
      formatDateTime(value, language, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Ho_Chi_Minh',
      }),
  };
};
