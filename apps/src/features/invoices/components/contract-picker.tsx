import {
  RecordPickerDialog,
  type DataTableColumn,
} from '@/components/data-display';
import {
  searchContracts,
  type ContractSummary,
} from '@/features/contracts/contract-reads';
import { useTranslate } from '@/lib/i18n/instance';

/** The Contracts of one Property in a table, searched by code, ten at a time. */
export const ContractPickerDialog = ({
  propertyId,
  onPick,
  close,
}: {
  propertyId: string;
  onPick: (contract: ContractSummary) => void;
  close: () => void;
}) => {
  const t = useTranslate();

  const columns: DataTableColumn<ContractSummary>[] = [
    {
      id: 'code',
      header: t('invoices:contract'),
      cell: (contract) => (
        <span className="break-words font-medium">{contract.code}</span>
      ),
    },
    {
      id: 'room',
      header: t('invoices:room'),
      cell: (contract) => contract.roomCode,
    },
    {
      id: 'holder',
      header: t('invoices:holder'),
      cell: (contract) => contract.holderName ?? '—',
    },
  ];

  return (
    <RecordPickerDialog
      title={t('invoices:pickContract')}
      searchLabel={t('invoices:searchByContractCode')}
      fetchPage={(query, signal) =>
        searchContracts(
          propertyId,
          {
            code: query.search || null,
            page: query.page,
            pageSize: query.pageSize,
          },
          signal,
        )
      }
      columns={columns}
      getId={(contract) => contract.id}
      rowLabel={(contract) => contract.code}
      pickable={() => true}
      onPick={onPick}
      close={close}
      emptyText={t('invoices:noMatchingContracts')}
    />
  );
};
