import { ServiceList } from '@/features/billing/components/service-list';

import { usePropertyScope } from '../property-scoped-layout';

const ServicesPage = () => {
  const { propertyId } = usePropertyScope();

  return <ServiceList key={propertyId} propertyId={propertyId} />;
};

export default ServicesPage;
