import { Lock, Pencil } from 'lucide-react';
import * as React from 'react';

import { StatusBadge } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useTranslate } from '@/lib/i18n/instance';

import type { Contract } from '../api/contract-contracts';
import { wholeMonths } from '../lib/contract-dates';
import {
  chargeStartBasisLabel,
  contractDepositState,
  depositStateLabel,
  depositStateTone,
} from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

const Item = ({
  label,
  children,
  hint,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
  wide?: boolean;
}) => (
  <div
    className={wide ? 'min-w-0 space-y-1 sm:col-span-2' : 'min-w-0 space-y-1'}
  >
    <dt className="text-metadata text-muted-foreground">{label}</dt>
    <dd className="min-w-0 whitespace-pre-line text-body font-medium [overflow-wrap:anywhere]">
      {children}
    </dd>
    {hint && (
      <p className="text-metadata font-normal text-muted-foreground">{hint}</p>
    )}
  </div>
);

const Card2 = ({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <Card className="min-w-0 space-y-form p-card">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-metadata font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {aside}
    </div>
    <dl className="grid gap-x-form gap-y-3 sm:grid-cols-2">{children}</dl>
  </Card>
);

/** A whole number of months of rent, for a deposit that is exactly that. */
const rentMonths = (rent: string, deposit: string | null) => {
  if (deposit === null) return null;
  const r = Number(rent);
  const d = Number(deposit);
  if (!Number.isSafeInteger(r) || !Number.isSafeInteger(d) || r <= 0 || d <= 0)
    return null;

  return d % r === 0 && d / r <= 12 ? d / r : null;
};

/**
 * "What money was agreed": rent and billing, the period with the agreed deposit, then the
 * free-text terms. A term the submit needs and that is still empty says so in the
 * warning colour; a locked term says why and where to unlock it.
 */
export const ContractTermsView = ({
  contract,
  canEdit,
  onEdit,
}: {
  contract: Contract;
  canEdit: boolean;
  onEdit: () => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const terms = contract.terms;
  const deposit = contractDepositState(contract);
  const months = contract.plannedEndDate
    ? wholeMonths(contract.startDate, contract.plannedEndDate)
    : null;
  const ratio = rentMonths(terms.rentAmount, terms.agreedDepositAmount);
  const draft = contract.status === 'draft';

  const missing = (
    <span className="font-normal text-warning">
      {t('contracts:notEnteredYet')}
      {draft && ` · ${t('contracts:neededBeforeSubmit')}`}
    </span>
  );
  const locked = contract.termsLocked && (
    <span className="inline-flex flex-wrap items-center gap-1 text-metadata font-normal text-muted-foreground">
      <Lock aria-hidden="true" className="size-3.5" />
      {t('contracts:lockedByDepositShort')}
    </span>
  );

  return (
    <div className="space-y-form">
      {canEdit && (
        <div className="flex flex-wrap items-center justify-between gap-toolbar">
          <p className="text-body text-muted-foreground">
            {contract.termsLocked
              ? t('contracts:lockedByDeposit')
              : t('contracts:termsEditableInDraft')}
          </p>
          <Button type="button" variant="outline" onClick={onEdit}>
            <Pencil aria-hidden="true" className="size-4" />
            {t('contracts:editTerms')}
          </Button>
        </div>
      )}
      <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-form">
          <Card2 title={t('contracts:rentAndBilling')} aside={locked}>
            <Item label={t('contracts:rentAmount')}>
              <span className="text-section-title tabular-nums">
                {format.money(terms.rentAmount)}
              </span>{' '}
              <span className="text-metadata font-normal text-muted-foreground">
                {t('contracts:perMonth')}
              </span>
            </Item>
            <Item label={t('contracts:billingDay')}>
              {terms.billingDay === null
                ? missing
                : t('contracts:dayNumberValue', { v0: terms.billingDay })}
            </Item>
            <Item
              label={t('contracts:chargeStartBasis')}
              hint={
                terms.chargeStartBasis
                  ? terms.chargeStartBasis === 'contract_start'
                    ? t('contracts:chargeFromContractStartHelp')
                    : t('contracts:chargeFromActualMoveInHelp')
                  : undefined
              }
              wide
            >
              {terms.chargeStartBasis
                ? chargeStartBasisLabel(terms.chargeStartBasis, t)
                : missing}
            </Item>
          </Card2>
          <Card2 title={t('contracts:textTerms')}>
            <Item label={t('contracts:textTerms')} wide>
              {terms.textTerms ?? (
                <span className="font-normal text-muted-foreground">
                  {t('contracts:notProvided')}
                </span>
              )}
            </Item>
            <Item label={t('contracts:note')} wide>
              {terms.note ?? (
                <span className="font-normal text-muted-foreground">
                  {t('contracts:notProvided')}
                </span>
              )}
            </Item>
          </Card2>
        </div>
        <div className="min-w-0">
          <Card2 title={t('contracts:period')}>
            <Item label={t('contracts:startDate')}>
              {format.date(contract.startDate)}
            </Item>
            <Item
              label={t('contracts:plannedEndDate')}
              hint={
                months ? t('contracts:monthsValue', { v0: months }) : undefined
              }
            >
              {contract.plannedEndDate ? (
                format.date(contract.plannedEndDate)
              ) : (
                <span className="font-normal text-muted-foreground">
                  {t('contracts:openEnded')}
                </span>
              )}
            </Item>
            <Item
              label={t('contracts:agreedDeposit')}
              hint={
                ratio
                  ? t('contracts:equalsMonthsOfRent', { v0: ratio })
                  : undefined
              }
              wide
            >
              {terms.agreedDepositAmount === null ? (
                missing
              ) : (
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span className="text-section-title tabular-nums">
                    {format.money(terms.agreedDepositAmount)}
                  </span>
                  <StatusBadge
                    label={depositStateLabel(deposit, t)}
                    tone={depositStateTone(deposit)}
                  />
                </span>
              )}
            </Item>
          </Card2>
        </div>
      </div>
    </div>
  );
};
