import { tenantsHref } from '@/features/tenants/lib/tenant-links';

import { PropertyScopedLayout } from '../property-scoped-layout';

const TenantsLayout = () => (
  <PropertyScopedLayout
    copy={{
      title: 'tenants:tenants',
      chooseTitle: 'tenants:chooseAProperty',
      chooseDescription: 'tenants:chooseAPropertyToWorkWithTenants',
      notFoundTitle: 'tenants:tenantNotFound',
      notFoundDescription: 'tenants:theTenantIsInvalidOrOutsideThisProperty',
    }}
    idParam="tenantId"
    listHref={tenantsHref}
  />
);

export default TenantsLayout;
