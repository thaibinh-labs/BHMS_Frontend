import { useParams } from 'react-router';

import { PeriodDetail } from '@/features/billing/components/period-detail';

import { usePropertyScope } from '../property-scoped-layout';

const PeriodPage = () => {
  const { propertyId } = usePropertyScope();
  const periodId = useParams().periodId!;

  return (
    <PeriodDetail
      key={`${propertyId}:${periodId}`}
      propertyId={propertyId}
      periodId={periodId}
    />
  );
};

export default PeriodPage;
