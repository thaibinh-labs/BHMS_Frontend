import {
  Banknote,
  CalendarClock,
  CalendarDays,
  FileText,
  Home,
  PiggyBank,
  User,
  type LucideIcon,
} from 'lucide-react';
import * as React from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import type { ContractFormValues } from '../lib/contract-form-values';
import { chargeStartBasisLabel } from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

import type { Selection } from './contract-term-fields';

/** A filled row has a solid icon; one still to fill has a quiet one, both readable on the card. */
const Row = ({
  icon: Icon,
  label,
  children,
  detail,
  filled,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
  detail?: React.ReactNode;
  filled: boolean;
}) => (
  <div className="flex gap-3">
    <span
      aria-hidden="true"
      className={cn(
        'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
        filled
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-foreground',
      )}
    >
      <Icon className="size-4" />
    </span>
    <div className="min-w-0">
      <p className="text-metadata text-muted-foreground">{label}</p>
      <p className="break-words text-body font-medium">{children}</p>
      {detail && (
        <p className="text-metadata text-muted-foreground">{detail}</p>
      )}
    </div>
  </div>
);

const digitsOf = (value: string) => value.replace(/[\s.,]/g, '');

/** A whole number of months of rent, when the deposit is exactly that. */
const months = (rent: string, deposit: string) => {
  const r = Number(rent);
  const d = Number(deposit);

  return Number.isSafeInteger(r) &&
    Number.isSafeInteger(d) &&
    r > 0 &&
    d > 0 &&
    d % r === 0 &&
    d / r <= 12
    ? d / r
    : null;
};

/** What the form holds so far: unfilled values say so in place, and what follows the create. */
export const ContractCreateSummary = ({
  form,
  selection,
  footer,
}: {
  form: UseFormReturn<ContractFormValues>;
  selection: Selection;
  /** The create action and its messages, under the summary. */
  footer?: React.ReactNode;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useContractFormat();
  const [startDate, plannedEndDate, rentAmount, billingDay, basis, deposit] =
    useWatch({
      control: form.control,
      name: [
        'startDate',
        'plannedEndDate',
        'rentAmount',
        'billingDay',
        'chargeStartBasis',
        'agreedDepositAmount',
      ],
    });
  const rent = digitsOf(rentAmount);
  const agreed = digitsOf(deposit);
  const money = (digits: string) =>
    /^\d+$/.test(digits) ? formatMoney(digits, language) : null;
  const ratio = months(rent, agreed);
  const duration = format.duration(startDate, plannedEndDate);
  const { room, holder } = selection;

  const pending = (text: string) => (
    <span className="font-normal text-warning">{text}</span>
  );
  const notChosen = pending(t('contracts:notChosenYet'));
  const notEntered = pending(t('contracts:notEnteredYet'));
  const steps = [
    t('contracts:submitForSignature'),
    t('contracts:collectTheDeposit'),
    t('contracts:signAndActivate'),
  ];

  return (
    <Card
      role="region"
      aria-label={t('contracts:createSummary')}
      className="min-w-0 space-y-form p-card xl:sticky xl:top-[calc(var(--header-height)+1rem)] xl:max-h-[calc(100dvh-var(--header-height)-2rem)] xl:overflow-y-auto"
    >
      <h2 className="text-section-title">{t('contracts:createSummary')}</h2>

      <div className="space-y-3">
        <Row
          filled={Boolean(room)}
          icon={Home}
          label={t('contracts:room')}
          detail={
            room
              ? [
                  room.typeLabel,
                  t('contracts:peopleValue', { v0: room.capacity }),
                ]
                  .filter(Boolean)
                  .join(' · ')
              : undefined
          }
        >
          {room ? t('contracts:roomValue', { v0: room.code }) : notChosen}
        </Row>
        <Row
          filled={Boolean(holder)}
          icon={User}
          label={t('contracts:primaryContractHolder')}
          detail={holder?.phone}
        >
          {holder ? holder.fullName : notChosen}
        </Row>
      </div>

      <hr className="border-border" />

      <Row
        filled={Boolean(startDate)}
        icon={CalendarDays}
        label={t('contracts:period')}
        detail={
          startDate
            ? plannedEndDate
              ? duration
              : t('contracts:openEnded')
            : undefined
        }
      >
        {startDate ? (
          <>
            {format.date(startDate)}
            {plannedEndDate && ` → ${format.date(plannedEndDate)}`}
          </>
        ) : (
          notChosen
        )}
      </Row>

      <hr className="border-border" />

      <div className="space-y-3">
        <Row
          filled={money(rent) !== null}
          icon={Banknote}
          label={t('contracts:rentAmount')}
          detail={money(rent) ? t('contracts:perMonth') : undefined}
        >
          {money(rent) ?? notEntered}
        </Row>
        <Row
          filled={agreed === '0' || money(agreed) !== null}
          icon={PiggyBank}
          label={t('contracts:agreedDeposit')}
          detail={
            ratio ? t('contracts:equalsMonthsOfRent', { v0: ratio }) : undefined
          }
        >
          {agreed === '0'
            ? t('contracts:noDeposit')
            : money(agreed) ?? notEntered}
        </Row>
        <Row
          filled={billingDay.trim() !== ''}
          icon={CalendarClock}
          label={t('contracts:taskBillingDay')}
        >
          {billingDay.trim()
            ? t('contracts:dayNumberValue', { v0: billingDay.trim() })
            : notEntered}
        </Row>
        <Row
          filled={Boolean(basis)}
          icon={FileText}
          label={t('contracts:taskChargeBasis')}
        >
          {basis === 'contract_start' || basis === 'actual_move_in'
            ? chargeStartBasisLabel(basis, t)
            : notEntered}
        </Row>
      </div>

      <hr className="border-border" />

      <div className="space-y-2">
        <h3 className="text-metadata font-medium text-muted-foreground">
          {t('contracts:afterCreating')}
        </h3>
        <ol className="flex flex-wrap gap-x-3 gap-y-1 text-metadata text-muted-foreground">
          {steps.map((step, index) => (
            <li key={step} className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-muted text-metadata font-medium text-foreground"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      {footer}
    </Card>
  );
};
