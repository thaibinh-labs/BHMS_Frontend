import { capabilityKeys } from '@/lib/capabilities';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { Capability } from '../api/access-contracts';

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

const actionLabels = (t: Translate = translate): Record<string, string> => ({
  create: t('common:create'),
  read: t('access:view'),
  manage: t('access:manage'),
  record: t('access:record'),
  correct: t('access:correct'),
  'sensitive.read': t('access:viewSensitiveInformation'),
  'users.manage': t('access:manageUsers'),
  'operational.read': t('access:viewOperations'),
  'financial.read': t('access:viewFinancialData'),
});

export const capabilityLabel = (
  capability: Capability,
  t: Translate = translate,
) => actionLabels(t)[capability.action] ?? capability.action;

export const permissionModuleLabel = (
  module: string,
  t: Translate = translate,
) => moduleLabels(t)[module] ?? module;

export const localCapabilityMetadata: Capability[] = capabilityKeys.map(
  (key) => ({
    key,
    module: key.split('.')[0],
    action: key.slice(key.indexOf('.') + 1),
  }),
);
