import type { CapabilityKey } from '@/lib/capabilities';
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
 * and `resend` repeats the same body, so `sendCreate` reuses the same key.
 */
export const useInvoiceCreateCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'invoices:create',
    refreshPolicy: invoiceRefreshPolicy(session.actor, propertyId),
    quiet: ['validation', 'duplicate-conflict', 'lifecycle-conflict'],
  });

  return {
    ...write,
    create: <T>(capability: CapabilityKey, work: () => Promise<T>) =>
      write.run(allowed(propertyId, capability), work, { idempotent: true }),
  };
};
