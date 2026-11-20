import { useQuery } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell, createPageAction } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import {
  isEmptySearch,
  tenantSearchSchema,
  type TenantSearch,
  type TenantSummary,
} from '../api/tenant-contracts';
import { tenantKeys, type TenantSearchKey } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import { tenantStatusLabel, tenantStatusTone } from '../lib/tenant-labels';
import { tenantCreateHref, tenantDetailHref } from '../lib/tenant-links';

import { TenantLinkDialog } from './tenant-link-dialog';

const pageSize = 20;
const blankDraft = { fullName: '', phone: '', documentNumber: '' };
const noCriteria = tenantSearchSchema.parse({});

// Opaque id per submitted search: the query key must not carry the criteria themselves.
let submissions = 0;

export const TenantList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = usePropertyContext();
  const canSearchDocument = context.can('tenant.sensitive.read');
  // Only the Owner links an existing Tenant; the server decides.
  const canLink =
    context.can('tenant.manage') && Boolean(actor?.hasGlobalPropertyAccess);
  const [linking, setLinking] = React.useState(false);

  // Criteria stay in memory only: never in the URL, the query string or the query key.
  const [draft, setDraft] = React.useState(blankDraft);
  const [phoneError, setPhoneError] = React.useState<string>();
  const [applied, setApplied] = React.useState<{
    id: TenantSearchKey['criteria'];
    criteria: TenantSearch;
  }>({ id: 'none', criteria: noCriteria });
  const [page, setPage] = React.useState(1);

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

  const apply = (input: typeof blankDraft) => {
    const result = tenantSearchSchema.safeParse({
      ...input,
      documentNumber: canSearchDocument ? input.documentNumber : '',
    });
    setPhoneError(
      result.success
        ? undefined
        : formatValidationIssue(result.error.issues[0], t),
    );
    if (!result.success) return;
    setApplied({
      id: isEmptySearch(result.data) ? 'none' : (submissions += 1),
      criteria: result.data,
    });
    setPage(1);
  };

  const filtered = applied.id !== 'none';
  const field = (
    name: keyof typeof blankDraft,
    label: string,
    maxLength: number,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <label
      htmlFor={`tenant-search-${name}`}
      className="grid min-w-0 flex-1 gap-2 text-sm sm:min-w-48"
    >
      {label}
      <Input
        id={`tenant-search-${name}`}
        maxLength={maxLength}
        autoComplete="off"
        value={draft[name]}
        onChange={(event) =>
          setDraft((current) => ({ ...current, [name]: event.target.value }))
        }
        {...props}
      />
    </label>
  );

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
                      kind: 'command' as const,
                      label: t('tenants:linkExistingTenant'),
                      shortLabel: t('tenants:link'),
                      icon: <Link2 aria-hidden="true" />,
                      onSelect: () => setLinking(true),
                    },
                  ]
                : []),
            ]
          : []
      }
    >
      {linking && (
        <TenantLinkDialog
          propertyId={propertyId}
          close={() => setLinking(false)}
        />
      )}
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('tenants:searchTenants')}
            className="flex min-w-0 flex-wrap items-end gap-toolbar"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft);
            }}
          >
            {field('fullName', t('tenants:fullName'), 200)}
            {field('phone', t('tenants:phone'), 50, {
              type: 'tel',
              'aria-invalid': Boolean(phoneError),
              'aria-describedby': 'tenant-search-phone-error',
            })}
            {canSearchDocument &&
              field('documentNumber', t('tenants:documentNumber'), 100)}
            <Button type="submit">{t('common:search')}</Button>
            {filtered && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDraft(blankDraft);
                  apply(blankDraft);
                }}
              >
                {t('tenants:clearSearch')}
              </Button>
            )}
            <p
              id="tenant-search-phone-error"
              role={phoneError ? 'alert' : undefined}
              className="w-full text-body font-medium text-destructive-text empty:hidden"
            >
              {phoneError}
            </p>
          </form>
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
