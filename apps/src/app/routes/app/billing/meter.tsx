import { useParams } from 'react-router';

import { MeterDetail } from '@/features/billing/components/meter-detail';

import { usePropertyScope } from '../property-scoped-layout';

const MeterPage = () => {
  const { propertyId } = usePropertyScope();
  const meterId = useParams().meterId!;

  return (
    <MeterDetail
      key={`${propertyId}:${meterId}`}
      propertyId={propertyId}
      meterId={meterId}
    />
  );
};

export default MeterPage;
