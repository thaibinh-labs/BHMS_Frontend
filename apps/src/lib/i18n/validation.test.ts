// @vitest-environment node
import { z } from 'zod';

import { createAppI18n, translatorFor } from './instance';
import { validationErrorMap } from './validation';

const t = translatorFor(createAppI18n('en'));

const messageFor = (schema: z.ZodType, value: unknown) =>
  schema.safeParse(value, { error: validationErrorMap(t) }).error?.issues[0]
    ?.message;

test.each([
  ['missing value', z.string(), undefined, 'validation:required'],
  ['null value', z.string(), null, 'validation:required'],
  ['wrong type', z.string(), 5, 'validation:invalid'],
  ['non-integer', z.number().int(), 1.5, 'validation:integer'],
  ['empty text', z.string().min(1), '', 'validation:required'],
  ['email', z.email(), 'x', 'validation:email'],
  ['other format', z.string().regex(/^a$/), 'b', 'validation:format'],
  ['enum', z.enum(['a', 'b']), 'c', 'validation:selection'],
  ['literal', z.literal('a'), 'b', 'validation:invalid'],
] as const)('localizes %s', (_name, schema, value, key) => {
  expect(messageFor(schema, value)).toBe(t(key));
});

test('localizes text and number limits with their values', () => {
  expect(messageFor(z.string().min(3), 'a')).toBe(
    t('validation:textMinimum', { minimum: '3' }),
  );
  expect(messageFor(z.string().max(1), 'ab')).toBe(
    t('validation:textMaximum', { maximum: '1' }),
  );
  expect(messageFor(z.number().min(3), 1)).toBe(
    t('validation:minimum', { minimum: '3' }),
  );
  expect(messageFor(z.number().max(1), 3)).toBe(
    t('validation:maximum', { maximum: '1' }),
  );
});
