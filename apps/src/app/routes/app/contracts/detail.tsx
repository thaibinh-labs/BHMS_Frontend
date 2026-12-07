import { useParams } from 'react-router';

import { ContractServicesTab } from '@/features/billing/components/contract-services-tab';
import { ContractSettlement } from '@/features/billing/components/contract-settlement';
import {
  ContractDetail,
  type ContractRelated,
} from '@/features/contracts/components/contract-detail';
import { ContractInvoicesTab } from '@/features/invoices/components/contract-invoices-tab';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { usePropertyScope } from '../property-scoped-layout';

type Contract = Parameters<NonNullable<ContractRelated['overview']>>[0];

// The Contract page shows its services, settlement and invoices without Contracts importing them.
const ContractDetailPage = () => {
  const t = useTranslate();
  const { can } = usePropertyContext();
  const { propertyId } = usePropertyScope();
  const contractId = useParams().contractId!;

  const billing = can('billing.read');
  const related: ContractRelated = {
    tabs: [
      ...(billing
        ? [
            {
              value: 'dich-vu',
              label: t('billing:servicesTab'),
              render: (contract: Contract) => (
                <ContractServicesTab
                  propertyId={propertyId}
                  contractId={contract.id}
                  startDate={contract.startDate}
                  editable={
                    contract.status !== 'ended' &&
                    contract.status !== 'cancelled'
                  }
                />
              ),
            },
          ]
        : []),
      ...(can('invoice.read')
        ? [
            {
              value: 'hoa-don',
              label: t('invoices:invoicesTab'),
              render: (contract: Contract) => (
                <ContractInvoicesTab
                  propertyId={propertyId}
                  contractId={contract.id}
                  ended={contract.status === 'ended'}
                />
              ),
            },
          ]
        : []),
    ],
    overview: billing
      ? (contract) =>
          contract.status === 'ended' && contract.actualEndDate ? (
            <ContractSettlement
              propertyId={propertyId}
              contractId={contract.id}
              actualEndDate={contract.actualEndDate}
            />
          ) : null
      : undefined,
  };

  return (
    <ContractDetail
      key={`${propertyId}:${contractId}`}
      propertyId={propertyId}
      id={contractId}
      related={related}
    />
  );
};

export default ContractDetailPage;
