import { PeriodList } from '@/features/billing/components/period-list';

import { usePropertyScope } from '../property-scoped-layout';

const PeriodsPage = () => {
  const { propertyId } = usePropertyScope();

  return <PeriodList key={propertyId} propertyId={propertyId} />;
};

export default PeriodsPage;
