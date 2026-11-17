import type { StatusTone } from '@/components/data-display';
import type { Translate } from '@/lib/i18n/resources';

import type { Tenant } from '../api/tenant-contracts';

type Gender = NonNullable<Tenant['gender']>;
type DocumentType = NonNullable<Tenant['identityDocument']>['type'];

const capitalize = <S extends string>(value: S) =>
  (value.charAt(0).toUpperCase() + value.slice(1)) as Capitalize<S>;

// Keys are built from the contract values, so the values live only in tenant-contracts.
// A missing translation is a type error. API values stay English; `CCCD` keeps its case.
export const tenantStatusLabel = (status: Tenant['status'], t: Translate) =>
  t(`tenants:status${capitalize(status)}`);

export const tenantStatusTone = (status: Tenant['status']): StatusTone =>
  status === 'active' ? 'success' : 'secondary';

export const genderLabel = (gender: Gender, t: Translate) =>
  t(`tenants:gender${capitalize(gender)}`);

export const documentTypeLabel = (type: DocumentType, t: Translate) =>
  t(`tenants:documentType${capitalize(type)}`);
