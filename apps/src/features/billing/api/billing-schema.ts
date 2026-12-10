import type { z } from 'zod';

import { parseContract, uuidSchema } from '@/lib/api-contracts';

/** Parses a billing response against its schema. */
export const parseBillingResponse = <S extends z.ZodType>(
  schema: S,
  response: unknown,
): z.output<S> => parseContract(schema, response);

export const parseId = (value: string) => uuidSchema.parse(value);
