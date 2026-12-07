import { useParams } from 'react-router';

import { ContractServicesTab } from '@/features/billing/components/contract-services-tab';
import { ContractSettlement } from '@/features/billing/components/contract-settlement';
import {
  ContractDetail,
  type ContractRelated,
} from '@/features/contracts/components/contract-detail';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { usePropertyScope } from '../property-scoped-layout';

// The Contract page shows its services and settlement without Contracts importing Billing.
const ContractDetailPage = () => {
  const t = useTranslate();
  const { can } = usePropertyContext();
  const { propertyId } = usePropertyScope();
  const contractId = useParams().contractId!;

  const related: ContractRelated = can('billing.read')
    ? {
        tabs: [
          {
            value: 'dich-vu',
            label: t('billing:servicesTab'),
            render: (contract) => (
              <ContractServicesTab
                propertyId={propertyId}
                contractId={contract.id}
                startDate={contract.startDate}
                editable={
                  contract.status !== 'ended' && contract.status !== 'cancelled'
                }
              />
            ),
          },
        ],
        overview: (contract) =>
          contract.status === 'ended' && contract.actualEndDate ? (
            <ContractSettlement
              propertyId={propertyId}
              contractId={contract.id}
              actualEndDate={contract.actualEndDate}
            />
          ) : null,
      }
    : {};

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
