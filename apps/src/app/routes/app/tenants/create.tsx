import { TenantCreate } from '@/features/tenants/components/tenant-create';

import { usePropertyScope } from '../property-scoped-layout';

const TenantCreatePage = () => {
  const { propertyId } = usePropertyScope();

  return <TenantCreate key={propertyId} propertyId={propertyId} />;
};

export default TenantCreatePage;
