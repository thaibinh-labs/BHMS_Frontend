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

/**
 * Every Contract the Tenant belongs to, in three groups: in force, coming up (draft and
 * waiting for the signature) and over. Each card carries the stays of that Contract, so
 * the history is part of the Contract and not a tab of its own. The two reads load
 * apart: a failing stays read shows its own retry inside the cards.
 */
export const TenantContractsTab = ({
  propertyId,
  tenantId,
}: {
  propertyId: string;
  tenantId: string;
}) => {
  const t = useTranslate();
  const date = useDate();
  const { roles, stays } = useTenantContracts(propertyId, tenantId);
  const items = roles.data ?? [];
  const upcoming = ['draft', 'pending_signature'];
  const groups = [
    {
      key: 'inForce',
      title: t('tenants:groupInForce'),
      items: items.filter((role) => role.contractStatus === 'active'),
    },
    {
      key: 'upcoming',
      title: t('tenants:groupUpcoming'),
      items: items.filter((role) => upcoming.includes(role.contractStatus)),
    },
    {
      key: 'over',
      title: t('tenants:groupOver'),
      items: items.filter(
        (role) =>
          role.contractStatus !== 'active' &&
          !upcoming.includes(role.contractStatus),
      ),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="space-y-section">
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
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <h2 className="text-section-title">{group.title}</h2>
          <ul className="grid gap-form lg:grid-cols-2">
            {group.items.map((role) => (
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
                      <StatusBadge
                        label={role.contractStatus}
                        tone="secondary"
                      />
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
                  <ul className="space-y-1 border-t pt-2">
                    {stays.isError && (
                      <li>
                        <button
                          type="button"
                          className="text-metadata text-primary underline-offset-4 hover:underline"
                          onClick={() => void stays.refetch()}
                        >
                          {t('tenants:retryStays')}
                        </button>
                      </li>
                    )}
                    {stays.data
                      ?.filter((stay) => stay.contractId === role.contractId)
                      .map((stay) => (
                        <li
                          key={stay.id}
                          className="flex flex-wrap items-center gap-2 text-metadata"
                        >
                          <StatusBadge
                            label={occupantStatusLabel(stay.status, t)}
                            tone={
                              stay.status === 'active' ? 'success' : 'secondary'
                            }
                          />
                          <span className="text-muted-foreground">
                            {date(stay.startDate)}
                            {stay.endDate
                              ? ` – ${date(stay.endDate)}`
                              : ` – ${t('tenants:stillThere')}`}
                          </span>
                        </li>
                      ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};
