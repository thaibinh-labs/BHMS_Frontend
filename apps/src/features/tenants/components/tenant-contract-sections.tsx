import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import {
  contractDetailHref,
  contractStatusLabel,
  contractStatusTone,
  occupantStatusLabel,
} from '@/features/contracts/contract-reads';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

export const contractRolesSectionId = 'tenant-contract-roles';

const contractStatuses = [
  'draft',
  'pending_signature',
  'active',
  'ended',
  'cancelled',
] as const;
type ContractStatus = (typeof contractStatuses)[number];

/** A status this release does not know is shown by its code rather than hidden. */
const knownStatus = (status: string): status is ContractStatus =>
  (contractStatuses as readonly string[]).includes(status);

const useDate = () => {
  const language = useLanguage();

  return (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
};

const CodeLink = ({
  propertyId,
  contractId,
  code,
}: {
  propertyId: string;
  contractId: string;
  code: string;
}) => (
  <Link
    className={`inline-flex min-h-touch items-center font-medium text-primary ${standaloneLinkDecoration}`}
    to={contractDetailHref(propertyId, contractId)}
  >
    {code}
  </Link>
);

const Roles = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const t = useTranslate();
  const date = useDate();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: tenantKeys.contractRoles(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.contractRoles(propertyId, tenantId, signal),
  });

  return (
    <Card id={contractRolesSectionId} className="min-w-0 p-card">
      <PageSection title={t('tenants:contractRoles')}>
        <div className="space-y-form border-t pt-form">
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {query.data?.length === 0 && (
            <p className="text-body text-muted-foreground">
              {t('tenants:noContractRoles')}
            </p>
          )}
          <ul className="space-y-2">
            {query.data?.map((role) => (
              <li
                key={role.contractId}
                className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border p-3"
              >
                <div className="min-w-0 space-y-1">
                  <CodeLink
                    propertyId={propertyId}
                    contractId={role.contractId}
                    code={role.contractCode}
                  />
                  <p className="text-metadata text-muted-foreground">
                    {role.isPrimary
                      ? t('tenants:primaryContractHolder')
                      : t('tenants:coTenant')}
                    {' · '}
                    {t('tenants:roomValue', { v0: role.roomCode })}
                    {' · '}
                    {date(role.startDate)}
                    {role.actualEndDate
                      ? ` – ${date(role.actualEndDate)}`
                      : role.plannedEndDate
                        ? ` – ${date(role.plannedEndDate)}`
                        : ''}
                  </p>
                </div>
                {knownStatus(role.contractStatus) ? (
                  <StatusBadge
                    label={contractStatusLabel(role.contractStatus, t)}
                    tone={contractStatusTone(role.contractStatus)}
                  />
                ) : (
                  <StatusBadge label={role.contractStatus} tone="secondary" />
                )}
              </li>
            ))}
          </ul>
        </div>
      </PageSection>
    </Card>
  );
};

const Stays = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const t = useTranslate();
  const date = useDate();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: tenantKeys.occupancies(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.occupancies(propertyId, tenantId, signal),
  });

  return (
    <Card className="min-w-0 p-card">
      <PageSection title={t('tenants:stayHistory')}>
        <div className="space-y-form border-t pt-form">
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {query.data?.length === 0 && (
            <p className="text-body text-muted-foreground">
              {t('tenants:noStays')}
            </p>
          )}
          <ul className="space-y-2">
            {query.data?.map((stay) => (
              <li
                key={stay.id}
                className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border p-3"
              >
                <div className="min-w-0 space-y-1">
                  <CodeLink
                    propertyId={propertyId}
                    contractId={stay.contractId}
                    code={stay.contractCode}
                  />
                  <p className="text-metadata text-muted-foreground">
                    {t('tenants:roomValue', { v0: stay.roomCode })}
                    {' · '}
                    {date(stay.startDate)}
                    {stay.endDate
                      ? ` – ${date(stay.endDate)}`
                      : ` – ${t('tenants:stillThere')}`}
                  </p>
                </div>
                <StatusBadge
                  label={occupantStatusLabel(stay.status, t)}
                  tone={stay.status === 'active' ? 'success' : 'secondary'}
                />
              </li>
            ))}
          </ul>
        </div>
      </PageSection>
    </Card>
  );
};

/**
 * The Contract roles and the stays of a Tenant, each loaded apart from the profile and
 * from each other, so one failing shows its own retry and never blanks the rest. Both
 * reads need `tenant.read` and `contract.read`; without the second, nothing is shown.
 */
export const TenantContractSections = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const context = usePropertyContext();
  if (!context.can('tenant.read') || !context.can('contract.read')) return null;

  return (
    <>
      <Roles propertyId={propertyId} tenantId={tenantId} />
      <Stays propertyId={propertyId} tenantId={tenantId} />
    </>
  );
};
