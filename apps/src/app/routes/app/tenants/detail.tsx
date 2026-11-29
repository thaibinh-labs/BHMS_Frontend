import { useParams } from 'react-router';

import { TenantContractsTab } from '@/features/contracts/components/tenant-contracts-tab';
import { TenantDetail } from '@/features/tenants/components/tenant-detail';

import { usePropertyScope } from '../property-scoped-layout';

// The key drops page state when the Property or the Tenant changes.
const TenantDetailPage = () => {
  const { propertyId } = usePropertyScope();
  const tenantId = useParams().tenantId!;

  return (
    <TenantDetail
      key={`${propertyId}:${tenantId}`}
      propertyId={propertyId}
      id={tenantId}
      contractsTab={(id) => (
        <TenantContractsTab propertyId={propertyId} tenantId={id} />
      )}
    />
  );
};

export default TenantDetailPage;
