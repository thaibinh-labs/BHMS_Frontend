import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { AccessRole, Capability } from '../api/access-contracts';

export const moduleLabels = (
  t: Translate = translate,
): Record<string, string> => ({
  property: t('common:property'),
  tenant: t('access:tenants'),
  contract: t('access:contracts'),
  deposit: t('access:deposits'),
  billing: t('common:utilitiesAndServices'),
  invoice: t('access:invoices'),
  payment: t('access:payments'),
  access: t('access:accessAdministration'),
  audit: t('common:auditLog'),
  report: t('common:reports'),
});

export const permissionGroupLabels = (
  t: Translate = translate,
): Record<string, string> => ({
  operations: t('access:propertiesAndResidents'),
  finance: t('access:operationalFinance'),
  administration: t('access:accessAndMonitoring'),
});

export const permissionGroupModules: Record<string, readonly string[]> = {
  operations: ['property', 'tenant', 'contract', 'deposit'],
  finance: ['billing', 'invoice', 'payment'],
  administration: ['access', 'audit', 'report'],
};

const actionLabels = (t: Translate = translate): Record<string, string> => ({
  create: t('common:create'),
  read: 'Xem',
  manage: t('access:manage'),
  record: t('access:record'),
  correct: t('access:correct'),
  'sensitive.read': t('access:viewSensitiveInformation'),
  'users.manage': t('access:manageUsers'),
  'roles.manage': t('access:manageRoles'),
  'operational.read': t('access:viewOperations'),
  'financial.read': t('access:viewFinancialData'),
});

export const capabilityLabel = (
  capability: Capability,
  t: Translate = translate,
) => actionLabels(t)[capability.action] ?? capability.action;

export const capabilityGroup = (module: string) =>
  Object.entries(permissionGroupModules).find(([, modules]) =>
    modules.includes(module),
  )?.[0] ?? module;

const keys = [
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
];

const ownerOnly = new Set([
  'property.create',
  'invoice.correct',
  'payment.correct',
]);

export const localCapabilityMetadata: Capability[] = keys.map((key) => ({
  key,
  module: key.split('.')[0],
  action: key.slice(key.indexOf('.') + 1),
  propertyEligible: !ownerOnly.has(key),
}));

export const protectedCapabilities = [
  'access.users.manage',
  'access.roles.manage',
];

export const resultingPermissions = (
  role: AccessRole | undefined,
  grants: readonly string[],
) => [...new Set([...(role?.capabilities ?? []), ...grants])].sort();

export const fitsCeiling = (
  keys: readonly string[],
  ceiling: readonly string[],
) => keys.every((key) => ceiling.includes(key));

export const samePermissions = (a: readonly string[], b: readonly string[]) =>
  new Set(a).size === new Set(b).size && a.every((key) => b.includes(key));

export const canAssignRole = (role: AccessRole, propertyId: string) =>
  role.isActive &&
  !role.isProtected &&
  (role.propertyId === null || role.propertyId === propertyId);

export const membershipProblem = (
  role: AccessRole | undefined,
  grants: readonly string[],
  ceiling: readonly string[],
  isGlobal: boolean,
) => {
  if (!role?.isActive || role.isProtected)
    return 'access:selectAnActiveRoleAtThisProperty' as const;
  const next = resultingPermissions(role, grants);
  if (!next.includes('property.read'))
    return 'access:membersMustRetainPropertyRead' as const;
  if (!isGlobal && !fitsCeiling(next, ceiling))
    return 'access:theResultingPermissionsExceedYourPermissionsAtThisProperty' as const;

  return null;
};

/** Retain returned identifiers; incomplete metadata must never drive replacement. */
export const unknownCapabilities = (
  keys: readonly string[],
  metadata: readonly Capability[],
) =>
  [...new Set(keys)].filter(
    (key) => !metadata.some((item) => item.key === key),
  );

export const capabilityProblem = (
  keys: readonly string[],
  metadata: readonly Capability[],
  propertyEligible = true,
) => {
  if (new Set(keys).size !== keys.length)
    return 'access:eachCapabilityCanOnlyBeSelectedOnce' as const;
  if (unknownCapabilities(keys, metadata).length)
    return 'access:someCapabilitiesAreUnrecognizedSynchronizeTheCapabilityCatalogBeforeSaving' as const;
  if (
    propertyEligible &&
    keys.some(
      (key) => !metadata.find((item) => item.key === key)?.propertyEligible,
    )
  )
    return 'access:onlyValidPropertyLevelCapabilitiesMayBeSelected' as const;

  return null;
};
