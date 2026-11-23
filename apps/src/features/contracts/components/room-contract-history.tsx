import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';
import {
  contractStatusLabel,
  contractStatusTone,
} from '../lib/contract-labels';
import { contractDetailHref, contractsHref } from '../lib/contract-links';

const pageSize = 20;

/**
 * The Contracts of one Room, newest first. The search needs `contract.read`, so a reader
 * without it sees no section at all. The holder name is shown only with `contract.manage`.
 */
export const RoomContractHistory = ({
  propertyId,
  roomId,
}: {
  propertyId: string;
  roomId: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const context = usePropertyContext();
  const allowed = context.can('contract.read');

  const query = useQuery({
    queryKey: contractKeys.search(actor, propertyId, {
      criteria: `room:${roomId}`,
      holder: 'none',
      page: 1,
    }),
    queryFn: ({ signal }) =>
      contractsApi.search(propertyId, { roomId, pageSize }, signal),
    enabled: allowed,
  });
  if (!allowed) return null;

  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
  const items = query.data?.items ?? [];

  return (
    <Card className="min-w-0 p-card">
      <PageSection title={t('contracts:contractsOfTheRoom')}>
        <div className="space-y-form border-t pt-form">
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {query.data && items.length === 0 && (
            <p className="text-body text-muted-foreground">
              {t('contracts:theRoomHasNoContractsYet')}
            </p>
          )}
          {items.length > 0 && (
            <ul className="space-y-2">
              {items.map((contract) => (
                <li
                  key={contract.id}
                  className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border p-3"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      className={`inline-flex min-h-touch items-center font-medium text-primary ${standaloneLinkDecoration}`}
                      to={contractDetailHref(propertyId, contract.id)}
                    >
                      {contract.code}
                    </Link>
                    <p className="text-metadata text-muted-foreground">
                      {date(contract.startDate)}
                      {contract.plannedEndDate
                        ? ` – ${date(contract.plannedEndDate)}`
                        : ''}
                      {[contract.holderName, contract.holderPhone].filter(
                        Boolean,
                      ).length > 0 &&
                        ` · ${[contract.holderName, contract.holderPhone]
                          .filter(Boolean)
                          .join(' · ')}`}
                    </p>
                  </div>
                  <StatusBadge
                    label={contractStatusLabel(contract.status, t)}
                    tone={contractStatusTone(contract.status)}
                  />
                </li>
              ))}
            </ul>
          )}
          {query.data && query.data.totalCount > items.length && (
            <Link
              className={`inline-flex min-h-touch items-center text-primary ${standaloneLinkDecoration}`}
              to={contractsHref(propertyId, { view: 'contracts', roomId })}
            >
              {t('contracts:seeAllContractsOfTheRoom')}
            </Link>
          )}
        </div>
      </PageSection>
    </Card>
  );
};
