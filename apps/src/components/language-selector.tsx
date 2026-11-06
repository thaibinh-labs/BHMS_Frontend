import { useTranslation } from 'react-i18next';

import { selectLanguage, useTranslate } from '@/lib/i18n/instance';
import { normalizeLanguage } from '@/lib/i18n/language';

// compact: the app header has no room for full language names at 320px.
export const LanguageSelector = ({
  compact = false,
}: {
  compact?: boolean;
}) => {
  const t = useTranslate();
  const { i18n } = useTranslation();

  return (
    <label className="inline-flex shrink-0 items-center gap-2 text-sm">
      <span className="sr-only">{t('common:language')}</span>
      <select
        aria-label={t('common:language')}
        className="h-9 rounded-control border border-input bg-background px-2 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        value={normalizeLanguage(i18n.resolvedLanguage) ?? 'vi'}
        onChange={(event) => {
          const language = normalizeLanguage(event.target.value);
          if (language) void selectLanguage(language, i18n);
        }}
      >
        <option value="vi" title="Tiếng Việt">
          {compact ? 'VI' : 'Tiếng Việt'}
        </option>
        <option value="en" title="English">
          {compact ? 'EN' : 'English'}
        </option>
      </select>
    </label>
  );
};
