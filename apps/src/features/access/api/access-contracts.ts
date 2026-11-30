import { z } from 'zod';

import { uuidSchema } from '@/lib/api-contracts';

export const propertyAccessSchema = z.object({
  propertyId: uuidSchema,
  /** The fixed role at this Property; Owner for a global Owner. */
  role: z.string().nullable(),
  effectiveCapabilities: z.array(z.string()),
  accessVersion: uuidSchema,
  hasGlobalAccess: z.boolean(),
});

export type PropertyAccess = z.infer<typeof propertyAccessSchema>;

/** A capability key split into the module and action used for labels. */
export type Capability = { key: string; module: string; action: string };
