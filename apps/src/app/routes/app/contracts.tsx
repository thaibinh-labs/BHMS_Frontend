import { useMatch, useParams, useSearchParams } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { ContractCreate } from '@/features/contracts/components/contract-create';
import { ContractDetail } from '@/features/contracts/components/contract-detail';
import { ContractList } from '@/features/contracts/components/contract-list';
import { DepositList } from '@/features/contracts/components/deposit-list';
import {
  contractsHref,
  contractsView,
} from '@/features/contracts/lib/contract-links';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

/** CatalogGuard has already checked the session, the context and `contract.read`. */
const ContractsRoute = () => {
  const t = useTranslate();
  const { selection, can } = usePropertyContext();
  const [params] = useSearchParams();
  const { contractId } = useParams();
  const create = useMatch('/app/contracts/new');

  // Contract routes exist only under a Property; the all-Properties scope has none.
  if (selection.kind !== 'property')
    return (
      <PageShell
        title={t('contracts:contracts')}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t('contracts:contracts') },
        ]}
      >
        <EmptyState
          title={t('contracts:chooseAProperty')}
          description={t('contracts:chooseAPropertyToWorkWithContracts')}
        />
      </PageShell>
    );

  const { propertyId } = selection;

  if (contractId && !uuidSchema.safeParse(contractId).success)
    return (
      <PageShell
        title={t('contracts:contractNotFound')}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t('contracts:contracts'), href: contractsHref(propertyId) },
          { label: t('common:dataNotFound') },
        ]}
        actions={[backToListAction(contractsHref(propertyId), t)]}
      >
        <EmptyState
          title={t('common:dataNotFound')}
          description={t('contracts:theContractIsInvalidOrOutsideThisProperty')}
        />
      </PageShell>
    );

  // The key drops page state when the Property or the Contract changes.
  if (create)
    return <ContractCreate key={propertyId} propertyId={propertyId} />;

  return contractId ? (
    <ContractDetail
      key={`${propertyId}:${contractId}`}
      propertyId={propertyId}
      id={contractId}
    />
  ) : contractsView(params.get('view'), can) === 'deposits' ? (
    <DepositList key={propertyId} propertyId={propertyId} />
  ) : (
    <ContractList key={propertyId} propertyId={propertyId} />
  );
};

export default ContractsRoute;
