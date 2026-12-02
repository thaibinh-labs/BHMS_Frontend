import { z } from 'zod';

import { parseContract, uuidSchema } from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';
import { hasNoControlCharacters } from '@/lib/validation-rules';

export const blank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

export const text = (max: number, multiline = false) =>
  z
    .string()
    .refine(
      (value) => hasNoControlCharacters(value, { multiline }),
      validationIssue('billing:controlCharactersAreNotAllowed'),
    )
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

export const optionalText = (max: number) =>
  z.preprocess(
    (value) => (blank(value) ? null : value),
    text(max, true).nullable(),
  );

/** `YYYY-MM`, the month a version or an assignment starts. */
export const monthSchema = z
  .string()
  .refine(
    (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value),
    validationIssue('billing:enterAMonth'),
  );

/** Parses a billing response against its schema. */
export const parseBillingResponse = <S extends z.ZodType>(
  schema: S,
  response: unknown,
): z.output<S> => parseContract(schema, response);

export const parseId = (value: string) => uuidSchema.parse(value);
