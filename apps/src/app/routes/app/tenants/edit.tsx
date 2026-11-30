import { useParams } from 'react-router';

import { TenantEdit } from '@/features/tenants/components/tenant-edit';

import { usePropertyScope } from '../property-scoped-layout';

const TenantEditPage = () => {
  const { propertyId } = usePropertyScope();
  const tenantId = useParams().tenantId!;

  return (
    <TenantEdit
      key={`${propertyId}:${tenantId}`}
      propertyId={propertyId}
      id={tenantId}
    />
  );
};

export default TenantEditPage;
