import { formatNumber } from '@/lib/i18n/format';
import type { Language } from '@/lib/i18n/language';

export const formatFileSize = (bytes: number, language: Language) =>
  bytes >= 1024 * 1024
    ? `${formatNumber(bytes / (1024 * 1024), language, { maximumFractionDigits: 1 })} MB`
    : `${formatNumber(Math.max(1, Math.round(bytes / 1024)), language)} KB`;
