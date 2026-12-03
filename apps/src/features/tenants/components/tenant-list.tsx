import { useQuery } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';

import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell, createPageAction } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { type TenantSummary } from '../api/tenant-contracts';
import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import { useTenantSearch } from '../hooks/use-tenant-search';
import { tenantStatusLabel, tenantStatusTone } from '../lib/tenant-labels';
import {
  tenantCreateHref,
  tenantDetailHref,
  tenantLinkHref,
} from '../lib/tenant-links';

import { TenantSearchForm } from './tenant-search-form';

const pageSize = 20;

export const TenantList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = usePropertyContext();
  const canSearchDocument = context.can('tenant.sensitive.read');
  // Only the Owner links an existing Tenant; the server decides.
  const canLink =
    context.can('tenant.manage') && Boolean(actor?.hasGlobalPropertyAccess);
  const search = useTenantSearch(canSearchDocument);
  const { applied, page, setPage, filtered } = search;

  const query = useQuery({
    queryKey: tenantKeys.search(actor, propertyId, {
      criteria: applied.id,
      page,
    }),
    queryFn: ({ signal }) =>
      tenantsApi.search(
        propertyId,
        { ...applied.criteria, page, pageSize },
        signal,
      ),
    enabled: context.can('tenant.read'),
  });

  const columns = [
    {
      id: 'name',
      header: t('tenants:fullName'),
      cell: (tenant: TenantSummary) => (
        <TablePrimaryLink href={tenantDetailHref(propertyId, tenant.id)}>
          <span className="break-words font-medium">{tenant.fullName}</span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'phone',
      header: t('tenants:phone'),
      cell: (tenant: TenantSummary) =>
        tenant.phone ?? (
          <span className="text-muted-foreground">
            {t('tenants:notProvided')}
          </span>
        ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (tenant: TenantSummary) => (
        <StatusBadge
          label={tenantStatusLabel(tenant.status, t)}
          tone={tenantStatusTone(tenant.status)}
        />
      ),
    },
  ];

  return (
    <PageShell
      title={t('tenants:tenants')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants') },
      ]}
      actions={
        context.can('tenant.manage')
          ? [
              createPageAction(
                {
                  id: 'create-tenant',
                  label: t('tenants:createTenant'),
                  to: tenantCreateHref(propertyId),
                },
                t,
              ),
              ...(canLink
                ? [
                    {
                      id: 'link-tenant',
                      kind: 'link' as const,
                      label: t('tenants:linkExistingTenant'),
                      shortLabel: t('tenants:link'),
                      icon: <Link2 aria-hidden="true" />,
                      to: tenantLinkHref(propertyId),
                    },
                  ]
                : []),
            ]
          : []
      }
    >
      <PageContent
        toolbar={
          <TenantSearchForm
            search={search}
            canSearchDocument={canSearchDocument}
            label={t('tenants:searchTenants')}
          />
        }
      >
        <QueryList
          query={query}
          items={(data) => data.items}
          empty={
            <EmptyState
              title={
                page > 1
                  ? t('common:noDataOnThisPage')
                  : filtered
                    ? t('tenants:noMatchingTenants')
                    : t('tenants:noTenantsYet')
              }
              description={
                filtered
                  ? t('tenants:tryOtherCriteriaOrClearTheSearch')
                  : t('tenants:noTenantsAtThisPropertyYet')
              }
              action={
                page > 1 ? (
                  <Button action="firstPage" onClick={() => setPage(1)}>
                    {t('common:goToFirstPage')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('tenants:tenantList')}
              data={items}
              columns={columns}
              getRowId={(tenant) => tenant.id}
              pagination={{
                page,
                pageSize,
                totalRecords: data.totalCount,
                totalPages: Math.max(1, Math.ceil(data.totalCount / pageSize)),
              }}
              onPageChange={setPage}
              rowActions={(tenant) => (
                <TableDetailLink
                  label={t('tenants:viewTenantValue', { v0: tenant.fullName })}
                  to={tenantDetailHref(propertyId, tenant.id)}
                />
              )}
            />
          )}
        </QueryList>
      </PageContent>
    </PageShell>
  );
};
