import { formatRent, formatDateTime } from './format';
import { createAppI18n, translatorFor } from './instance';
import { detectLanguage, normalizeLanguage } from './language';
import { resources } from './resources';

const placeholders = (value: string) =>
  [...value.matchAll(/\{\{\s*([^},\s]+)[^}]*\}\}/g)]
    .map((match) => match[1])
    .sort();

test('catalogs have complete semantic keys and identical interpolation arguments', () => {
  for (const namespace of Object.keys(
    resources.vi,
  ) as (keyof typeof resources.vi)[]) {
    const vi = resources.vi[namespace] as Record<string, string>;
    const en = resources.en[namespace] as Record<string, string>;
    const semanticKeys = (catalog: Record<string, string>) =>
      [
        ...new Set(
          Object.keys(catalog).map((key) => key.replace(/_(one|other)$/, '')),
        ),
      ].sort();
    expect(semanticKeys(vi)).toEqual(semanticKeys(en));

    for (const [key, value] of Object.entries(vi)) {
      expect(value.trim()).not.toBe('');
      expect(en[key]?.trim()).toBeTruthy();
      expect(placeholders(value)).toEqual(placeholders(en[key]));
    }

    for (const value of Object.values(en)) expect(value.trim()).not.toBe('');
  }
});

test('independent instances do not capture each other’s language', async () => {
  const en = createAppI18n('en');
  const vi = createAppI18n('vi');
  const english = translatorFor(en);
  const vietnamese = translatorFor(vi);
  expect(english('common:save')).toBe('Save');
  expect(vietnamese('common:save')).toBe('Lưu');
  await en.changeLanguage('vi');
  expect(english('common:save')).toBe('Lưu');
  expect(vietnamese('common:save')).toBe('Lưu');
});

test('language detection uses explicit preference then supported browser languages', () => {
  expect(detectLanguage({ getItem: () => 'en-US' }, ['vi-VN'])).toBe('en');
  expect(
    detectLanguage({ getItem: () => 'invalid' }, ['fr', 'en-GB', 'vi']),
  ).toBe('en');
  expect(detectLanguage(undefined, ['fr'])).toBe('vi');
  expect(
    detectLanguage(
      {
        getItem: () => {
          throw new Error('blocked');
        },
      },
      ['vi-VN'],
    ),
  ).toBe('vi');
  expect(normalizeLanguage('VI-vn')).toBe('vi');
});

test.each(['vi', 'en'] as const)(
  'rent remains exact at Int64 maximum in %s',
  (language) => {
    const formatted = formatRent('9223372036854775807', language);
    expect(formatted.replace(/\D/g, '')).toBe('9223372036854775807');
    expect(formatRent('0', language)).toMatch(/0/);
    expect(
      formatDateTime('2026-11-03T23:30:00Z', language, {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hourCycle: 'h23',
      }),
    ).toContain('04');
  },
);

test('plural messages follow each language rather than requiring identical raw suffixes', () => {
  const en = translatorFor(createAppI18n('en'));
  const vi = translatorFor(createAppI18n('vi'));
  expect(en('common:valueRecords', { count: 1 })).toBe('1 record');
  expect(en('common:valueRecords', { count: 2 })).toBe('2 records');
  expect(vi('common:valueRecords', { count: 1 })).toBe('1 bản ghi');
  expect(vi('common:valueRecords', { count: 2 })).toBe('2 bản ghi');
});
