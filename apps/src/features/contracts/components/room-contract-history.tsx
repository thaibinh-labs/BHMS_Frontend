import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { useTranslate } from '@/lib/i18n/instance';

import { useRoomContracts } from '../hooks/use-room-contracts';
import {
  contractStatusLabel,
  contractStatusTone,
} from '../lib/contract-labels';
import { contractDetailHref, contractsHref } from '../lib/contract-links';
import { useContractFormat } from '../lib/use-contract-format';

const pageSize = 20;

/**
 * The Contracts of one Room in three groups: in force, coming up (draft and waiting for
 * the signature, which do not hold the Room) and over. The search needs `contract.read`,
 * so a reader without it sees no section at all. The holder name is shown only with
 * `contract.manage`.
 */
export const RoomContractHistory = ({
  propertyId,
  roomId,
}: {
  propertyId: string;
  roomId: string;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const { allowed, query, items } = useRoomContracts(
    propertyId,
    roomId,
    pageSize,
  );
  if (!allowed) return null;

  const groups = [
    {
      key: 'inForce',
      title: t('contracts:groupInForce'),
      items: items.filter((item) => item.status === 'active'),
    },
    {
      key: 'upcoming',
      title: t('contracts:groupUpcoming'),
      items: items.filter(
        (item) =>
          item.status === 'draft' || item.status === 'pending_signature',
      ),
    },
    {
      key: 'over',
      title: t('contracts:groupOver'),
      items: items.filter(
        (item) => item.status === 'ended' || item.status === 'cancelled',
      ),
    },
  ].filter((group) => group.items.length > 0);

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
          {groups.map((group) => (
            <section key={group.key} className="space-y-2">
              <h3 className="text-metadata font-medium uppercase tracking-wide text-muted-foreground">
                {group.title}
              </h3>
              <ul className="space-y-2">
                {group.items.map((contract) => (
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
                        {format.date(contract.startDate)}
                        {contract.plannedEndDate
                          ? ` – ${format.date(contract.plannedEndDate)}`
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
            </section>
          ))}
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
