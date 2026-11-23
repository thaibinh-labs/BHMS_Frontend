import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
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
import { cn } from '@/utils/cn';

import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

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

/**
 * Both reads need `tenant.read` and `contract.read`; without the second nothing is
 * requested and the tabs are not offered. The detail and the tabs share one query each,
 * so the counts, the header line and the lists never disagree.
 */
export const useTenantContracts = (propertyId: string, tenantId: string) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const enabled = context.can('tenant.read') && context.can('contract.read');

  const roles = useQuery({
    queryKey: tenantKeys.contractRoles(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.contractRoles(propertyId, tenantId, signal),
    enabled,
  });
  const stays = useQuery({
    queryKey: tenantKeys.occupancies(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.occupancies(propertyId, tenantId, signal),
    enabled,
  });

  return { enabled, roles, stays };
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

/** One Card per Contract the Tenant belongs to: code, status, role, Room and dates. */
export const TenantContractsTab = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const t = useTranslate();
  const date = useDate();
  const { roles } = useTenantContracts(propertyId, tenantId);

  return (
    <div className="space-y-form">
      <QueryState
        pending={roles.isPending}
        error={roles.error}
        retry={() => void roles.refetch()}
      />
      {roles.data?.length === 0 && (
        <p className="text-body text-muted-foreground">
          {t('tenants:noContractRoles')}
        </p>
      )}
      <ul className="grid gap-form lg:grid-cols-2">
        {roles.data?.map((role) => (
          <li key={role.contractId} className="min-w-0">
            <Card className="space-y-2 p-card">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <CodeLink
                  propertyId={propertyId}
                  contractId={role.contractId}
                  code={role.contractCode}
                />
                {knownStatus(role.contractStatus) ? (
                  <StatusBadge
                    label={contractStatusLabel(role.contractStatus, t)}
                    tone={contractStatusTone(role.contractStatus)}
                  />
                ) : (
                  <StatusBadge label={role.contractStatus} tone="secondary" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-metadata text-muted-foreground">
                <StatusBadge
                  label={
                    role.isPrimary
                      ? t('tenants:primaryContractHolder')
                      : t('tenants:coTenant')
                  }
                  tone={role.isPrimary ? 'information' : 'secondary'}
                />
                <span>{t('tenants:roomValue', { v0: role.roomCode })}</span>
                <span>
                  {date(role.startDate)}
                  {role.actualEndDate
                    ? ` – ${date(role.actualEndDate)}`
                    : role.plannedEndDate
                      ? ` – ${date(role.plannedEndDate)}`
                      : ''}
                </span>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** The stays as a timeline, newest first as the server orders them. */
export const TenantStaysTab = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const t = useTranslate();
  const date = useDate();
  const { stays } = useTenantContracts(propertyId, tenantId);

  return (
    <div className="space-y-form">
      <QueryState
        pending={stays.isPending}
        error={stays.error}
        retry={() => void stays.refetch()}
      />
      {stays.data?.length === 0 && (
        <p className="text-body text-muted-foreground">
          {t('tenants:noStays')}
        </p>
      )}
      <ol className="space-y-4">
        {stays.data?.map((stay) => (
          <li key={stay.id} className="flex min-w-0 gap-3">
            <span
              aria-hidden="true"
              className={cn(
                'mt-1.5 size-3 shrink-0 rounded-full border-2',
                stay.status === 'active' && 'border-success bg-success',
                stay.status === 'ended' && 'border-input bg-input',
                stay.status !== 'active' &&
                  stay.status !== 'ended' &&
                  'border-input',
              )}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {t('tenants:roomValue', { v0: stay.roomCode })}
                </span>
                <StatusBadge
                  label={occupantStatusLabel(stay.status, t)}
                  tone={stay.status === 'active' ? 'success' : 'secondary'}
                />
              </div>
              <p className="text-metadata text-muted-foreground">
                {date(stay.startDate)}
                {stay.endDate
                  ? ` – ${date(stay.endDate)}`
                  : ` – ${t('tenants:stillThere')}`}
              </p>
              <CodeLink
                propertyId={propertyId}
                contractId={stay.contractId}
                code={stay.contractCode}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
