import * as React from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { tenantCreateHref } from '@/features/tenants/tenant-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { cn } from '@/utils/cn';

import { chargeStartBasisValues } from '../api/contract-contracts';
import { monthsOfRent, wholeMonths } from '../lib/contract-dates';
import type { ContractFormValues } from '../lib/contract-form-values';
import { chargeStartBasisLabel } from '../lib/contract-labels';

import { RoomContractsNote, RoomPicker } from './room-picker';
import { TenantPicker } from './tenant-picker';

type TextField = keyof Pick<
  ContractFormValues,
  'rentAmount' | 'billingDay' | 'agreedDepositAmount'
>;

const FormCard = ({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <Card className="min-w-0 space-y-form p-card">
    <h2 className="text-section-title">{title}</h2>
    <div className={cn('grid gap-x-form gap-y-3 sm:grid-cols-2', className)}>
      {children}
    </div>
  </Card>
);

/**
 * The inputs shared by the create form and the terms edit form, as cards in working
 * order: Room, holder (create only), period, rent and billing, deposit, other terms. While
 * a deposit stands, the Room, the rent and the agreed deposit are read only: the server
 * refuses a change and names them, so the screen says so before the save. The terms a
 * submit needs are marked, not hidden.
 */
export const ContractTermFields = ({
  form,
  propertyId,
  mode,
  locked = false,
  contractId,
  holderLives,
  onHolderLivesChange,
}: {
  form: UseFormReturn<ContractFormValues>;
  propertyId: string;
  mode: 'create' | 'edit';
  locked?: boolean;
  /** The Contract being edited, left out of the Room's other Contracts. */
  contractId?: string;
  holderLives?: boolean;
  onHolderLivesChange?: (value: boolean) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const [showOther, setShowOther] = React.useState(mode === 'edit');
  const lockedText = locked ? t('contracts:lockedByDeposit') : undefined;
  const create = mode === 'create';
  const needed = create ? t('contracts:neededBeforeSubmit') : undefined;

  const [roomId, startDate, plannedEndDate, rentAmount, basis] = useWatch({
    control: form.control,
    name: [
      'roomId',
      'startDate',
      'plannedEndDate',
      'rentAmount',
      'chargeStartBasis',
    ],
  });
  const months = wholeMonths(startDate, plannedEndDate);

  const text = (
    name: TextField,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
    hint?: string,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input autoComplete="off" {...props} {...field} />
          </FormControl>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const date = (
    name: 'startDate' | 'plannedEndDate',
    label: string,
    hint?: string,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="min-w-0 space-y-1">
          <DatePicker
            label={label}
            name={field.name}
            value={field.value}
            timeZone="Asia/Ho_Chi_Minh"
            error={fieldState.error?.message}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
          />
          {hint && (
            <p className="text-metadata text-muted-foreground">{hint}</p>
          )}
        </div>
      )}
    />
  );

  const shortcuts: { label: string; value: string | null }[] = [
    {
      label: t('contracts:depositMonthsValue', { v0: 1 }),
      value: monthsOfRent(rentAmount, 1),
    },
    {
      label: t('contracts:depositMonthsValue', { v0: 2 }),
      value: monthsOfRent(rentAmount, 2),
    },
    { label: t('contracts:noDeposit'), value: '0' },
  ];

  return (
    <>
      <FormCard title={t('contracts:room')} className="sm:grid-cols-1">
        <FormField
          control={form.control}
          name="roomId"
          render={({ field, fieldState }) => (
            <RoomPicker
              propertyId={propertyId}
              label={t('contracts:room')}
              value={field.value}
              error={fieldState.error?.message ?? lockedText}
              disabled={locked}
              hint={t('contracts:aDraftDoesNotHoldTheRoom')}
              onChange={(next, room) => {
                field.onChange(next);
                // The Room price is only a starting value; the Contract keeps its own.
                if (create && room && !form.getFieldState('rentAmount').isDirty)
                  form.setValue('rentAmount', room.currentRentalAmount);
              }}
            />
          )}
        />
        <RoomContractsNote
          propertyId={propertyId}
          roomId={roomId}
          startDate={startDate}
          exceptContractId={contractId}
        />
      </FormCard>

      {create && (
        <FormCard
          title={t('contracts:primaryContractHolder')}
          className="sm:grid-cols-1"
        >
          <FormField
            control={form.control}
            name="primaryContractHolderTenantId"
            render={({ field, fieldState }) => (
              <TenantPicker
                propertyId={propertyId}
                label={t('contracts:primaryContractHolder')}
                value={field.value}
                error={fieldState.error?.message}
                canCreate={context.can('tenant.manage')}
                createHref={tenantCreateHref(propertyId)}
                onChange={field.onChange}
              />
            )}
          />
          <div className="space-y-1">
            <label className="flex min-h-touch items-center gap-2 text-body">
              <Checkbox
                checked={holderLives}
                onCheckedChange={(on) => onHolderLivesChange?.(on === true)}
              />
              {t('contracts:holderAlsoLives')}
            </label>
            <p className="text-metadata text-muted-foreground">
              {t('contracts:holderAlsoLivesHelp')}
            </p>
          </div>
        </FormCard>
      )}

      <FormCard title={t('contracts:period')}>
        {date('startDate', t('contracts:startDate'))}
        {date(
          'plannedEndDate',
          t('contracts:plannedEndDate'),
          months
            ? t('contracts:monthsValue', { v0: months })
            : t('contracts:leaveEmptyIfOpenEnded'),
        )}
      </FormCard>

      <FormCard title={t('contracts:rentAndBilling')}>
        {text(
          'rentAmount',
          t('contracts:rentAmountVnd'),
          { inputMode: 'numeric', readOnly: locked },
          lockedText ??
            (create ? t('contracts:rentIsStoredInTheContract') : undefined),
        )}
        {text(
          'billingDay',
          t('contracts:billingDay'),
          { inputMode: 'numeric', maxLength: 2 },
          [needed, t('contracts:shortMonthsUseTheLastDay')]
            .filter(Boolean)
            .join('. '),
        )}
        <FormField
          control={form.control}
          name="chargeStartBasis"
          render={({ field }) => (
            <FormItem className="min-w-0 sm:col-span-2">
              <fieldset className="space-y-2">
                <legend className="text-body font-medium">
                  {t('contracts:chargeStartBasis')}
                  {needed && (
                    <span className="ml-2 text-metadata font-normal text-muted-foreground">
                      {needed}
                    </span>
                  )}
                </legend>
                <div className="grid gap-form sm:grid-cols-2">
                  {chargeStartBasisValues.map((value) => (
                    // eslint-disable-next-line jsx-a11y/label-has-associated-control -- The label wraps the radio and its text.
                    <label
                      key={value}
                      className={cn(
                        'flex min-w-0 cursor-pointer items-start gap-2 rounded-card border p-3',
                        basis === value && 'border-primary bg-accent',
                      )}
                    >
                      <input
                        type="radio"
                        className="mt-1 size-4 accent-primary"
                        name={field.name}
                        value={value}
                        checked={basis === value}
                        onChange={() => field.onChange(value)}
                        onBlur={field.onBlur}
                      />
                      <span className="min-w-0">
                        <span className="block text-body font-medium">
                          {chargeStartBasisLabel(value, t)}
                        </span>
                        <span className="block text-metadata text-muted-foreground">
                          {value === 'contract_start'
                            ? t('contracts:chargeFromContractStartHelp')
                            : t('contracts:chargeFromActualMoveInHelp')}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormCard>

      <FormCard title={t('contracts:agreedDeposit')} className="sm:grid-cols-1">
        {text(
          'agreedDepositAmount',
          t('contracts:agreedDepositVnd'),
          { inputMode: 'numeric', readOnly: locked },
          lockedText ??
            [needed, t('contracts:depositIsAgreedOnly')]
              .filter(Boolean)
              .join('. '),
        )}
        {!locked && (
          <div className="flex flex-wrap items-end gap-2">
            {shortcuts.map((shortcut) => (
              <Button
                key={shortcut.label}
                type="button"
                variant="outline"
                size="sm"
                disabled={shortcut.value === null}
                onClick={() =>
                  form.setValue('agreedDepositAmount', shortcut.value ?? '', {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                {shortcut.label}
              </Button>
            ))}
          </div>
        )}
      </FormCard>

      {!showOther ? (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => setShowOther(true)}
        >
          {t('contracts:addOtherTermsAndNote')}
        </Button>
      ) : (
        <FormCard
          title={t('contracts:otherTermsAndNote')}
          className="sm:grid-cols-1"
        >
          <FormField
            control={form.control}
            name="textTerms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('contracts:textTerms')}</FormLabel>
                <FormControl>
                  <Textarea rows={4} maxLength={10000} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('contracts:note')}</FormLabel>
                <FormControl>
                  <Textarea rows={3} maxLength={2000} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormCard>
      )}
    </>
  );
};
