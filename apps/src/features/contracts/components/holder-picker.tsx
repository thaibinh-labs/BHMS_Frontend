import type { DataTableColumn } from '@/components/data-display';
import {
  searchTenants,
  type TenantSummary,
} from '@/features/tenants/tenant-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { tenantCriteria } from '../lib/contract-people';

import { RecordPickerDialog } from './record-picker-dialog';

/** What the form and the summary keep of the chosen primary holder. */
export type HolderChoice = {
  id: string;
  fullName: string;
  phone?: string | null;
};

/** Tenants of one Property in a table: search by name or phone, ten at a time. */
export const HolderPickerDialog = ({
  propertyId,
  onPick,
  close,
}: {
  propertyId: string;
  onPick: (tenant: TenantSummary) => void;
  close: () => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();

  const columns: DataTableColumn<TenantSummary>[] = [
    {
      id: 'person',
      header: t('contracts:personColumn'),
      cell: (tenant) => (
        <span className="break-words font-medium">{tenant.fullName}</span>
      ),
    },
    {
      id: 'phone',
      header: t('contracts:phoneColumn'),
      cell: (tenant) => tenant.phone ?? '',
    },
    {
      id: 'status',
      header: t('contracts:statusColumn'),
      cell: (tenant) =>
        tenant.status === 'active' ? null : (
          <span className="text-muted-foreground">
            {t('contracts:tenantInactive')}
          </span>
        ),
    },
  ];

  return (
    <RecordPickerDialog
      title={t('contracts:pickHolderTitle')}
      searchLabel={t('contracts:searchByNameOrPhone')}
      fetchPage={(query, signal) =>
        searchTenants(
          propertyId,
          {
            ...tenantCriteria(query.search),
            page: query.page,
            pageSize: query.pageSize,
          },
          signal,
        )
      }
      columns={columns}
      getId={(tenant) => tenant.id}
      rowLabel={(tenant) => tenant.fullName}
      pickable={(tenant) => tenant.status === 'active'}
      onPick={onPick}
      close={close}
      emptyText={t('contracts:noMatchingTenants')}
      footer={
        context.can('tenant.manage') ? (
          <p className="text-metadata text-muted-foreground">
            {t('contracts:noTenantYetHint')}
          </p>
        ) : null
      }
    />
  );
};
