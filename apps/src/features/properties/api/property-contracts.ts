import { z } from 'zod';

import {
  pageSchema,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';

export const propertySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  description: z.string().nullable(),
  status: z.enum(['active', 'inactive']),
  version: versionSchema,
});
export const propertyPageSchema = pageSchema(propertySchema);

export type Property = z.infer<typeof propertySchema>;
export type PropertyPage = z.infer<typeof propertyPageSchema>;
