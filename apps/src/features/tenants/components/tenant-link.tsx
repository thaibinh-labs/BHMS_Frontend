import { useQuery } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';
import { useNavigate } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell, backToListAction } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryList } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, IconHoverUnderline } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { type TenantSummary } from '../api/tenant-contracts';
import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import { useTenantLinkCommand } from '../hooks/use-tenant-link-command';
import { useTenantSearch } from '../hooks/use-tenant-search';
import { tenantStatusLabel, tenantStatusTone } from '../lib/tenant-labels';
import { tenantDetailHref, tenantsHref } from '../lib/tenant-links';

import { TenantSearchForm } from './tenant-search-form';

const pageSize = 20;

/**
 * Owner only: the Tenants not yet linked to this Property, listed up front and narrowed by the
 * search, with one action to link. The server decides who may; this only spares the others a dead page.
 */
export const TenantLink = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { actor } = useSession();
  const context = usePropertyContext();
  const canSearchDocument = context.can('tenant.sensitive.read');
  const canLink =
    context.can('tenant.manage') && Boolean(actor?.hasGlobalPropertyAccess);
  const command = useTenantLinkCommand(propertyId);
  const search = useTenantSearch(canSearchDocument);
  const { applied, page, setPage, filtered } = search;

  const query = useQuery({
    queryKey: tenantKeys.linkable(actor, propertyId, {
      criteria: applied.id,
      page,
    }),
    queryFn: ({ signal }) =>
      tenantsApi.searchScope(
        {
          ...applied.criteria,
          notLinkedToPropertyId: propertyId,
          page,
          pageSize,
        },
        signal,
      ),
    enabled: canLink,
  });

  const link = async (tenant: TenantSummary) => {
    const outcome = await command.link(tenant.id, tenant.version);

    if (outcome?.done) navigate(tenantDetailHref(propertyId, tenant.id));
  };

  const error = command.error;
  const stale = error?.kind === 'concurrency-conflict';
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
      title={t('tenants:linkExistingTenant')}
      headingPresentation="hidden"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
        { label: t('tenants:linkExistingTenant') },
      ]}
      actions={[backToListAction(tenantsHref(propertyId), t)]}
    >
      {canLink ? (
        <PageContent
          toolbar={
            <TenantSearchForm
              search={search}
              canSearchDocument={canSearchDocument}
              label={t('tenants:searchAllTenants')}
            />
          }
        >
          {error && (
            <Alert
              variant={error.kind === 'forbidden' ? 'destructive' : 'warning'}
            >
              <AlertTitle>{t('tenants:tenantNotLinked')}</AlertTitle>
              <AlertDescription>
                {stale
                  ? t('tenants:tenantChangedSearchAgain')
                  : error.kind === 'lifecycle-conflict'
                    ? t('tenants:tenantAlreadyLinkedHere')
                    : error.kind === 'forbidden'
                      ? t('tenants:onlyTheOwnerCanLinkTenants')
                      : t('tenants:reviewTheFormAndTryAgain')}
              </AlertDescription>
            </Alert>
          )}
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
                      : t('tenants:noTenantsToLink')
                }
                description={
                  filtered
                    ? t('tenants:tryOtherCriteriaOrClearTheSearch')
                    : t('tenants:everyTenantIsAlreadyLinkedHere')
                }
                action={
                  page > 1 ? (
                    <Button onClick={() => setPage(1)}>
                      {t('common:goToFirstPage')}
                    </Button>
                  ) : undefined
                }
              />
            }
          >
            {(items, data) => (
              <DataTable
                label={t('tenants:tenantsToLink')}
                data={items}
                columns={columns}
                getRowId={(tenant) => tenant.id}
                pagination={{
                  page,
                  pageSize,
                  totalRecords: data.totalCount,
                  totalPages: Math.max(
                    1,
                    Math.ceil(data.totalCount / pageSize),
                  ),
                }}
                onPageChange={setPage}
                rowActions={(tenant) => (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="group text-primary hover:bg-transparent active:text-primary-active"
                    disabled={command.busy || stale}
                    aria-label={t('tenants:linkTenantValueToThisProperty', {
                      v0: tenant.fullName,
                    })}
                    onClick={() => void link(tenant)}
                  >
                    <IconHoverUnderline>
                      <span className="inline-flex items-center gap-1.5">
                        <Link2 aria-hidden="true" className="size-4" />
                        {t('tenants:link')}
                      </span>
                    </IconHoverUnderline>
                  </Button>
                )}
              />
            )}
          </QueryList>
        </PageContent>
      ) : (
        <ForbiddenState />
      )}
    </PageShell>
  );
};
