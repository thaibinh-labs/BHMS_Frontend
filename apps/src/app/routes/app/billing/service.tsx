import { useParams } from 'react-router';

import { ServiceDetail } from '@/features/billing/components/service-detail';

import { usePropertyScope } from '../property-scoped-layout';

const ServicePage = () => {
  const { propertyId } = usePropertyScope();
  const serviceId = useParams().serviceId!;

  return (
    <ServiceDetail
      key={`${propertyId}:${serviceId}`}
      propertyId={propertyId}
      serviceId={serviceId}
    />
  );
};

export default ServicePage;
