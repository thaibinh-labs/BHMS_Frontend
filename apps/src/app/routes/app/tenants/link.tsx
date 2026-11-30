import { TenantLink } from '@/features/tenants/components/tenant-link';

import { usePropertyScope } from '../property-scoped-layout';

const TenantLinkPage = () => {
  const { propertyId } = usePropertyScope();

  return <TenantLink key={propertyId} propertyId={propertyId} />;
};

export default TenantLinkPage;
