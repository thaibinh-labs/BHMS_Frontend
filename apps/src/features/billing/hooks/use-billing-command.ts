import { useSession } from '@/lib/session/session-provider';
import { useWriteCommand, type AuthorityRule } from '@/lib/write-command';

import { billingRefreshPolicy } from '../api/billing-keys';

const manage = (propertyId: string): AuthorityRule => ({
  property: { id: propertyId, errorScope: 'caller' },
  allows: ({ can }) => can('billing.manage'),
});

/**
 * A create sent with an Idempotency-Key. After an unknown outcome the dialog stays locked
 * and `resend` repeats the same body, so `sendCreate` reuses the same key.
 */
export const useBillingCreateCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'billing:create',
    refreshPolicy: billingRefreshPolicy(session.actor, propertyId),
    quiet: ['validation', 'duplicate-conflict'],
  });

  return {
    ...write,
    create: <T>(work: () => Promise<T>) =>
      write.run(manage(propertyId), work, { idempotent: true }),
  };
};

/**
 * Every other billing write. The `version` in the body makes a repeat safe, so an unknown
 * outcome is settled by reloading. Conflicts are shown in place by the dialog.
 */
export const useBillingWriteCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'billing:write',
    refreshPolicy: billingRefreshPolicy(session.actor, propertyId),
    quiet: [
      'validation',
      'concurrency-conflict',
      'lifecycle-conflict',
      'duplicate-conflict',
    ],
  });

  return {
    ...write,
    exec: <T>(work: () => Promise<T>) =>
      write.run(manage(propertyId), work, { repeatable: true }),
  };
};
