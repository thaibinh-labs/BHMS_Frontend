import { ContractCreate } from '@/features/contracts/components/contract-create';

import { usePropertyScope } from '../property-scoped-layout';

const ContractCreatePage = () => {
  const { propertyId } = usePropertyScope();

  return <ContractCreate key={propertyId} propertyId={propertyId} />;
};

export default ContractCreatePage;
