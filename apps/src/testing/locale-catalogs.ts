import type { Catalogs } from '@/lib/i18n/resources';

const files = import.meta.glob<Record<string, string>>(
  '../lib/i18n/locales/*/*.json',
  { eager: true, import: 'default' },
);

/** Every catalog of both languages, loaded synchronously for tests. */
export const allCatalogs = Object.entries(files).reduce(
  (catalogs, [path, catalog]) => {
    const [, language, namespace] = /\/(\w+)\/(\w+)\.json$/.exec(path)!;
    catalogs[language as 'vi' | 'en'][namespace] = catalog;

    return catalogs;
  },
  { vi: {}, en: {} } as Record<
    'vi' | 'en',
    Record<string, Record<string, string>>
  >,
) as unknown as Record<'vi' | 'en', Catalogs>;
