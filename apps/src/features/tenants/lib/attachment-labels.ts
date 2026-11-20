import { formatNumber } from '@/lib/i18n/format';
import type { Language } from '@/lib/i18n/language';
import type { Translate } from '@/lib/i18n/resources';

import type { AttachmentSide } from '../api/tenant-contracts';

export const sideLabel = (side: AttachmentSide, t: Translate) =>
  side === 'front' ? t('tenants:frontSide') : t('tenants:backSide');

/** The server detects the type from the bytes; this only names it for the user. */
export const fileKindLabel = (contentType: string, t: Translate) =>
  contentType === 'application/pdf'
    ? t('tenants:pdfFile')
    : t('tenants:imageFile');

const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
  'image/heif': 'heic',
  'application/pdf': 'pdf',
};

export const downloadName = (side: AttachmentSide, contentType: string) =>
  `${side}.${extensions[contentType] ?? 'bin'}`;

export const formatFileSize = (bytes: number, language: Language) =>
  bytes >= 1024 * 1024
    ? `${formatNumber(bytes / (1024 * 1024), language, { maximumFractionDigits: 1 })} MB`
    : `${formatNumber(Math.max(1, Math.round(bytes / 1024)), language)} KB`;
