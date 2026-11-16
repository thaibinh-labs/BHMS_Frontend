import type { StatusTone } from '@/components/data-display';
import type { MessageKey, Translate } from '@/lib/i18n/resources';

import type { Tenant } from '../api/tenant-contracts';

type Gender = NonNullable<Tenant['gender']>;
type DocumentType = NonNullable<Tenant['identityDocument']>['type'];

// API values stay English and stable; only the labels are localized. `CCCD` keeps its upper case.
const statusKeys: Record<Tenant['status'], MessageKey> = {
  active: 'tenants:statusActive',
  inactive: 'tenants:statusInactive',
};
const genderKeys: Record<Gender, MessageKey> = {
  male: 'tenants:genderMale',
  female: 'tenants:genderFemale',
  other: 'tenants:genderOther',
  unspecified: 'tenants:genderUnspecified',
};
const documentTypeKeys: Record<DocumentType, MessageKey> = {
  CCCD: 'tenants:documentTypeCCCD',
  passport: 'tenants:documentTypePassport',
  other: 'tenants:documentTypeOther',
};

export const tenantStatusLabel = (status: Tenant['status'], t: Translate) =>
  t(statusKeys[status]);

export const tenantStatusTone = (status: Tenant['status']): StatusTone =>
  status === 'active' ? 'success' : 'secondary';

export const genderLabel = (gender: Gender, t: Translate) =>
  t(genderKeys[gender]);

export const documentTypeLabel = (type: DocumentType, t: Translate) =>
  t(documentTypeKeys[type]);
