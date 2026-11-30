import { MeterList } from '@/features/billing/components/meter-list';

import { usePropertyScope } from '../property-scoped-layout';

const MetersPage = () => {
  const { propertyId } = usePropertyScope();

  return <MeterList key={propertyId} propertyId={propertyId} />;
};

export default MetersPage;
