/** Capability keys the backend issues. A typo in a permission check must not compile. */
export const capabilityKeys = [
  'property.create',
  'property.read',
  'property.manage',
  'tenant.read',
  'tenant.manage',
  'tenant.sensitive.read',
  'contract.read',
  'contract.manage',
  'deposit.record',
  'billing.read',
  'billing.manage',
  'invoice.read',
  'invoice.manage',
  'invoice.correct',
  'payment.record',
  'payment.correct',
  'access.users.manage',
  'access.roles.manage',
  'audit.read',
  'report.operational.read',
  'report.financial.read',
] as const;

export type CapabilityKey = (typeof capabilityKeys)[number];
