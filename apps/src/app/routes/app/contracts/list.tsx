import { useSearchParams } from 'react-router';

import { ContractList } from '@/features/contracts/components/contract-list';
import { DepositList } from '@/features/contracts/components/deposit-list';
import { contractsView } from '@/features/contracts/lib/contract-links';
import { usePropertyContext } from '@/lib/property-context';

import { usePropertyScope } from '../property-scoped-layout';

/** Contracts and deposits share the module's base page, chosen by `view`. */
const ContractListPage = () => {
  const { propertyId } = usePropertyScope();
  const { can } = usePropertyContext();
  const [params] = useSearchParams();

  return contractsView(params.get('view'), can) === 'deposits' ? (
    <DepositList key={propertyId} propertyId={propertyId} />
  ) : (
    <ContractList key={propertyId} propertyId={propertyId} />
  );
};

export default ContractListPage;
