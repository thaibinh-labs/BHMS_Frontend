import { contractsHref } from '@/features/contracts/lib/contract-links';

import { PropertyScopedLayout } from '../property-scoped-layout';

const ContractsLayout = () => (
  <PropertyScopedLayout
    copy={{
      title: 'contracts:contracts',
      chooseTitle: 'contracts:chooseAProperty',
      chooseDescription: 'contracts:chooseAPropertyToWorkWithContracts',
      notFoundTitle: 'contracts:contractNotFound',
      notFoundDescription:
        'contracts:theContractIsInvalidOrOutsideThisProperty',
    }}
    idParam="contractId"
    listHref={(propertyId) => contractsHref(propertyId)}
  />
);

export default ContractsLayout;
