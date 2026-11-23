import * as React from 'react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import type { Contract } from '../api/contract-contracts';
import { useRoomContracts } from '../hooks/use-room-contracts';
import {
  contractDepositState,
  depositStateLabel,
  depositStateTone,
  roomStatusLabel,
} from '../lib/contract-labels';
import { contractDetailHref } from '../lib/contract-links';
import type { ContractTab } from '../lib/contract-readiness';
import { useContractFormat } from '../lib/use-contract-format';

const SummaryCard = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <Card className="min-w-0 space-y-3 p-card">
    <div className="flex min-w-0 items-center justify-between gap-2">
      <h3 className="text-metadata font-medium text-muted-foreground">
        {title}
      </h3>
      {action}
    </div>
    {children}
  </Card>
);

const TabLink = ({
  label,
  tab,
  onOpenTab,
}: {
  label: string;
  tab: ContractTab;
  onOpenTab: (tab: ContractTab) => void;
}) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    className="h-auto px-0 text-primary"
    onClick={() => onOpenTab(tab)}
  >
    {label}
  </Button>
);

const Meter = ({ value, max }: { value: number; max: number }) => (
  <div
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={value}
    className="h-2 overflow-hidden rounded-full bg-muted"
  >
    <div
      className={cn('h-full', value > max ? 'bg-destructive' : 'bg-primary')}
      style={{
        width: `${max === 0 ? 0 : Math.min(100, (value / max) * 100)}%`,
      }}
    />
  </div>
);

type Milestone = {
  key: string;
  label: string;
  when?: string;
  note?: string | null;
  tone?: 'done' | 'next' | 'plain';
};

/** Built only from what the detail already carries; later milestones are muted. */
const milestones = (
  contract: Contract,
  format: ReturnType<typeof useContractFormat>,
  t: ReturnType<typeof useTranslate>,
): Milestone[] => {
  const items: Milestone[] = [
    {
      key: 'created',
      label: t('contracts:timelineCreated'),
      when: format.instant(contract.createdAt),
      tone: 'done',
    },
  ];

  for (const deposit of contract.deposits) {
    items.push({
      key: `deposit-${deposit.id}`,
      label: t('contracts:timelineDepositCollected', {
        v0: format.money(deposit.amount),
      }),
      when: format.date(deposit.collectedOn),
      tone: 'done',
    });
    if (deposit.status === 'voided')
      items.push({
        key: `void-${deposit.id}`,
        label: t('contracts:timelineDepositVoided', {
          v0: format.money(deposit.amount),
        }),
        when: deposit.voidedAt ? format.instant(deposit.voidedAt) : undefined,
        note: deposit.voidReason,
        tone: 'done',
      });
  }

  if (contract.signedOn)
    items.push({
      key: 'signed',
      label: t('contracts:timelineSigned'),
      when: format.date(contract.signedOn),
      tone: 'done',
    });
  else if (
    contract.status === 'draft' ||
    contract.status === 'pending_signature'
  )
    items.push({
      key: 'sign',
      label: t('contracts:timelineSignPending'),
      when: t('contracts:timelinePlanned'),
      tone: 'next',
    });
  if (contract.movedInOn)
    items.push({
      key: 'moved-in',
      label: t('contracts:timelineMovedIn'),
      when: format.date(contract.movedInOn),
      tone: 'done',
    });
  items.push({
    key: 'start',
    label: t('contracts:timelineStart'),
    when: format.date(contract.startDate),
    tone: 'plain',
  });
  if (contract.plannedEndDate)
    items.push({
      key: 'planned-end',
      label: t('contracts:timelinePlannedEnd'),
      when: format.date(contract.plannedEndDate),
      tone: 'plain',
    });
  if (contract.actualEndDate)
    items.push({
      key: 'ended',
      label: t('contracts:timelineEnded'),
      when: format.date(contract.actualEndDate),
      note: contract.closureReason,
      tone: 'done',
    });
  if (contract.cancelledAt)
    items.push({
      key: 'cancelled',
      label: t('contracts:timelineCancelled'),
      when: format.instant(contract.cancelledAt),
      note: contract.cancelReason,
      tone: 'done',
    });

  return items;
};

/**
 * "What is this Contract and how is it going": three summary cards, each linking to the
 * tab that holds the detail, then the milestones. The task card is rendered above by the
 * detail, so this view repeats nothing the tabs already own.
 */
export const ContractOverview = ({
  propertyId,
  contract,
  holder,
  onOpenTab,
}: {
  propertyId: string;
  contract: Contract;
  holder: string | null;
  onOpenTab: (tab: ContractTab) => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const rooms = useRoomContracts(propertyId, contract.roomId);
  const others = rooms.items.filter(
    (item) =>
      item.id !== contract.id &&
      (item.status === 'draft' || item.status === 'pending_signature'),
  );
  const holdsRoom = contract.status === 'active';
  const deposit = contractDepositState(contract);
  const coTenants = contract.members?.filter((member) => !member.isPrimary);

  return (
    <div className="space-y-section">
      <div className="grid gap-form sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard title={t('contracts:room')}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-section-title">{contract.roomCode}</p>
            <StatusBadge
              label={roomStatusLabel(contract.roomStatus, t)}
              tone={
                contract.roomStatus === 'available' ? 'success' : 'information'
              }
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between gap-2 text-metadata text-muted-foreground">
              <span>{t('contracts:roomCardOccupants')}</span>
              <span className="tabular-nums">
                {t('contracts:occupantsOfCapacity', {
                  v0: contract.occupantCount,
                  v1: contract.roomCapacity,
                })}
              </span>
            </div>
            <Meter value={contract.occupantCount} max={contract.roomCapacity} />
          </div>
          {!holdsRoom &&
            (contract.status === 'draft' ||
              contract.status === 'pending_signature') && (
              <p className="text-metadata text-muted-foreground">
                {t('contracts:theContractDoesNotHoldTheRoomYet')}
              </p>
            )}
          {others.length > 0 && (
            <div className="space-y-1">
              <p className="text-metadata text-muted-foreground">
                {t('contracts:otherUnfinishedContracts', { v0: others.length })}
              </p>
              <ul className="flex flex-wrap gap-x-3">
                {others.map((item) => (
                  <li key={item.id}>
                    <Link
                      className={`inline-flex min-h-touch items-center text-metadata font-medium text-primary ${standaloneLinkDecoration}`}
                      to={contractDetailHref(propertyId, item.id)}
                    >
                      {item.code}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SummaryCard>

        <SummaryCard
          title={t('contracts:primaryContractHolder')}
          action={
            contract.members && (
              <TabLink
                label={t('contracts:seeAll')}
                tab="nguoi-tham-gia"
                onOpenTab={onOpenTab}
              />
            )
          }
        >
          <p className="font-medium">
            {holder ?? (
              <span className="font-normal text-muted-foreground">
                {t('contracts:notProvided')}
              </span>
            )}
          </p>
          {coTenants && (
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                label={t('contracts:coTenantsCount', { v0: coTenants.length })}
              />
              <StatusBadge
                label={t('contracts:occupantsCount', {
                  v0: contract.occupantCount,
                })}
              />
            </div>
          )}
        </SummaryCard>

        <SummaryCard
          title={t('contracts:moneyCard')}
          action={
            <TabLink
              label={t('contracts:seeTerms')}
              tab="dieu-khoan"
              onOpenTab={onOpenTab}
            />
          }
        >
          <div>
            <p className="text-section-title tabular-nums">
              {format.money(contract.terms.rentAmount)}
            </p>
            <p className="text-metadata text-muted-foreground">
              {t('contracts:perMonth')}
              {contract.terms.billingDay !== null &&
                ` · ${t('contracts:billingDayValue', { v0: contract.terms.billingDay })}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span className="text-muted-foreground">
              {t('contracts:agreedDeposit')}
            </span>
            {contract.terms.agreedDepositAmount !== null && (
              <span className="font-medium tabular-nums">
                {format.money(contract.terms.agreedDepositAmount)}
              </span>
            )}
            <StatusBadge
              label={depositStateLabel(deposit, t)}
              tone={depositStateTone(deposit)}
            />
          </div>
        </SummaryCard>
      </div>

      <SummaryCard title={t('contracts:milestones')}>
        <ol className="space-y-3">
          {milestones(contract, format, t).map((item) => (
            <li key={item.key} className="flex min-w-0 gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  'mt-1.5 size-3 shrink-0 rounded-full border-2',
                  item.tone === 'done' && 'border-success bg-success',
                  item.tone === 'next' && 'border-primary',
                  item.tone === 'plain' && 'border-input',
                )}
              />
              <div className="min-w-0">
                <p className="text-body">
                  <span className="font-medium">{item.label}</span>
                  {item.when && (
                    <span className="text-muted-foreground">
                      {' '}
                      · {item.when}
                    </span>
                  )}
                </p>
                {item.note && (
                  <p className="whitespace-pre-line text-metadata text-muted-foreground [overflow-wrap:anywhere]">
                    {item.note}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </SummaryCard>
    </div>
  );
};
