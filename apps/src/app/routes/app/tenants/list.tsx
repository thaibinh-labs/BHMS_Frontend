import { TenantList } from '@/features/tenants/components/tenant-list';

import { usePropertyScope } from '../property-scoped-layout';

// The key drops page state when the Property changes.
const TenantListPage = () => {
  const { propertyId } = usePropertyScope();

  return <TenantList key={propertyId} propertyId={propertyId} />;
};

export default TenantListPage;
