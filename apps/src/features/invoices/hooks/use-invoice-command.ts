import type { CapabilityKey } from '@/lib/capabilities';
import { propertyQueryPolicy } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useWriteCommand, type AuthorityRule } from '@/lib/write-command';

import { invoiceRefreshPolicy } from '../api/invoice-keys';

const allowed = (
  propertyId: string,
  capability: CapabilityKey,
): AuthorityRule => ({
  property: { id: propertyId, errorScope: 'caller' },
  allows: ({ can }) => can(capability),
});

/**
 * A create sent with an Idempotency-Key. After an unknown outcome the dialog stays locked
 * and `resend` repeats the same body, so `sendCreate` reuses the same key. A create that
 * also changes other modules' reads, such as the settlement on the Contract page, refreshes
 * the whole Property.
 */
export const useInvoiceCreateCommand = (
  propertyId: string,
  refresh: 'module' | 'property' = 'module',
) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'invoices:create',
    refreshPolicy:
      refresh === 'property'
        ? propertyQueryPolicy(session.actor, propertyId)
        : invoiceRefreshPolicy(session.actor, propertyId),
    quiet: ['validation', 'duplicate-conflict', 'lifecycle-conflict'],
  });

  return {
    ...write,
    create: <T>(capability: CapabilityKey, work: () => Promise<T>) =>
      write.run(allowed(propertyId, capability), work, { idempotent: true }),
  };
};

/**
 * Every other invoice write. The `version` in the body makes a repeat safe, so an unknown
 * outcome is settled by reloading. Conflicts are shown in place.
 */
export const useInvoiceWriteCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'invoices:write',
    refreshPolicy: invoiceRefreshPolicy(session.actor, propertyId),
    quiet: [
      'validation',
      'concurrency-conflict',
      'lifecycle-conflict',
      'duplicate-conflict',
    ],
  });

  return {
    ...write,
    exec: <T>(capability: CapabilityKey, work: () => Promise<T>) =>
      write.run(allowed(propertyId, capability), work, { repeatable: true }),
  };
};
