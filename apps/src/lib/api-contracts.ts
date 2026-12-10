import { z } from 'zod';

import { createApiError } from '@/lib/api-error';
import { validationIssue } from '@/lib/i18n/validation-issue';
import { hasNoControlCharacters } from '@/lib/validation-rules';

import { translate } from './i18n/instance';
import type { Translate } from './i18n/resources';

export const uuidSchema = z.guid();

export const integerSchema = z
  .union([z.number(), z.string().regex(/^-?\d+$/)])
  .transform(Number)
  .pipe(z.number().int().safe());

export const versionSchema = integerSchema.pipe(
  z.number().min(1).max(4294967295),
);

/** Missing, null, or only whitespace. */
export const blank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

/** A blank value becomes null, as the server stores it. */
export const optional = <S extends z.ZodType>(schema: S) =>
  z.preprocess((value) => (blank(value) ? null : value), schema.nullable());

// shortcut: max counts UTF-16 units, not code points, so astral characters hit the limit early; the server decides.
/** Trimmed text of 1 to `max` characters with no control characters. */
export const requiredText = (max: number, multiline = false) =>
  z
    .string()
    .refine(
      (value) => hasNoControlCharacters(value, { multiline }),
      validationIssue('validation:controlCharacters'),
    )
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

/** Optional free text, which may span lines. */
export const optionalText = (max: number) => optional(requiredText(max, true));

/** `YYYY-MM`. */
export const monthSchema = z
  .string()
  .refine(
    (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value),
    validationIssue('validation:month'),
  );

/** A day as `YYYY-MM-DD`, kept as text so no time zone shifts it. */
export const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Money arrives as a lossless numeric string, so a large amount is never rounded. */
export const amountSchema = z.union([
  z.string().regex(/^\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

/** A whole number that may be negative, such as a decrease, as a lossless string. */
export const signedAmountSchema = z.union([
  z.string().regex(/^-?\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

/**
 * VND typed by the user is a whole number. Grouping separators are dropped, and a value
 * beyond the safe integer range is refused instead of being rounded.
 */
export const moneyInput = z.preprocess(
  (value) =>
    typeof value === 'number'
      ? String(value)
      : typeof value === 'string'
        ? value.replace(/[\s.,]/g, '')
        : value,
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value),
      validationIssue('validation:wholeAmount'),
    )
    .transform(Number)
    .pipe(
      z
        .number()
        .refine(
          Number.isSafeInteger,
          validationIssue('validation:amountTooLarge'),
        ),
    ),
);

export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    totalCount: integerSchema.pipe(z.number().min(0)),
    page: integerSchema.pipe(z.number().min(1)),
    pageSize: integerSchema.pipe(z.number().min(1).max(100)),
  });

export type ListInput = { search?: string; page?: number; pageSize?: number };
export type HierarchyListInput = ListInput & { status?: 'active' | 'inactive' };

export const parseContract = <Schema extends z.ZodType>(
  schema: Schema,
  response: unknown,
  t: Translate = translate,
): z.output<Schema> => {
  const result = schema.safeParse(response);

  if (!result.success) {
    // Do not attach the response: it may contain private account information.
    throw createApiError('unexpected', {
      code: 'invalid_response',
      title: t('common:invalidResponseData'),
    });
  }

  return result.data;
};
