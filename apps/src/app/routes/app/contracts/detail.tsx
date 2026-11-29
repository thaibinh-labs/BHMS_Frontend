import { useParams } from 'react-router';

import { ContractDetail } from '@/features/contracts/components/contract-detail';

import { usePropertyScope } from '../property-scoped-layout';

const ContractDetailPage = () => {
  const { propertyId } = usePropertyScope();
  const contractId = useParams().contractId!;

  return (
    <ContractDetail
      key={`${propertyId}:${contractId}`}
      propertyId={propertyId}
      id={contractId}
    />
  );
};

export default ContractDetailPage;
