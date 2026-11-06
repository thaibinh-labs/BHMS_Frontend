export type Language = 'vi' | 'en';

export const languageStorageKey = 'bhms.ui.language';
export const locales: Record<Language, string> = { vi: 'vi-VN', en: 'en-US' };

export const normalizeLanguage = (
  value?: string | null,
): Language | undefined => {
  const language = value?.toLowerCase().split('-')[0];

  return language === 'vi' || language === 'en' ? language : undefined;
};

export const detectLanguage = (
  storage: Pick<Storage, 'getItem'> | undefined,
  browserLanguages: readonly string[],
): Language => {
  try {
    const saved = normalizeLanguage(storage?.getItem(languageStorageKey));
    if (saved) return saved;
  } catch {
    /* Browser storage can be unavailable. */
  }

  return browserLanguages.map(normalizeLanguage).find(Boolean) ?? 'vi';
};
