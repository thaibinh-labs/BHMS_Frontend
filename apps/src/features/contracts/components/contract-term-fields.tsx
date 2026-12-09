import * as React from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { PickerField } from '@/components/data-display';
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
import { Input, MoneyInput } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessTimeZone } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { chargeStartBasisValues } from '../api/contract-contracts';
import { monthsOfRent } from '../lib/contract-dates';
import type { ContractFormValues } from '../lib/contract-form-values';
import { chargeStartBasisLabel } from '../lib/contract-labels';

import { HolderPickerDialog, type HolderChoice } from './holder-picker';
import {
  RoomContractsNote,
  RoomPickerDialog,
  choiceOfRoom,
  type RoomChoice,
} from './room-picker';

type TextField = keyof Pick<ContractFormValues, 'billingDay'>;

export type Selection = { room?: RoomChoice; holder?: HolderChoice };

/**
 * The inputs shared by the create form and the terms edit form, in one card and in working
 * order: Room and holder (create only), period, rent and billing day, how rent is charged,
 * deposit, other terms. The Room and the holder are picked in a modal. A new Contract
 * starts with a deposit of one month of rent that follows the rent until it is edited.
 * While a deposit stands, the Room, the rent and the agreed deposit are read only: the
 * server refuses a change and names them, so the screen says so before the save.
 */
export const ContractTermFields = ({
  form,
  propertyId,
  mode,
  locked = false,
  contractId,
  initialRoom,
  onSelect,
  holderLives,
  onHolderLivesChange,
}: {
  form: UseFormReturn<ContractFormValues>;
  propertyId: string;
  mode: 'create' | 'edit';
  locked?: boolean;
  /** The Contract being edited, left out of the Room's other Contracts. */
  contractId?: string;
  initialRoom?: RoomChoice;
  /** Tells the caller what was picked, for a summary. */
  onSelect?: (selection: Selection) => void;
  holderLives?: boolean;
  onHolderLivesChange?: (value: boolean) => void;
}) => {
  const t = useTranslate();
  const create = mode === 'create';
  const lockedText = locked ? t('contracts:lockedByDeposit') : undefined;
  const [showOther, setShowOther] = React.useState(mode === 'edit');
  const [room, setRoom] = React.useState(initialRoom);
  const [holder, setHolder] = React.useState<HolderChoice>();
  const [dialog, setDialog] = React.useState<'room' | 'holder'>();
  const depositTouched = React.useRef(false);

  React.useEffect(() => {
    onSelect?.({ room, holder });
  }, [room, holder, onSelect]);

  const [roomId, startDate, rentAmount, basis] = useWatch({
    control: form.control,
    name: ['roomId', 'startDate', 'rentAmount', 'chargeStartBasis'],
  });

  // The deposit follows the rent as one month until the user sets it.
  React.useEffect(() => {
    if (!create || depositTouched.current) return;
    form.setValue('agreedDepositAmount', monthsOfRent(rentAmount, 1) ?? '');
  }, [create, rentAmount, form]);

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
        <FormItem className="min-w-0">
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
  const rent = (label: string, hint?: string) => (
    <FormField
      control={form.control}
      name="rentAmount"
      render={({ field }) => (
        <FormItem className="min-w-0">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <MoneyInput
              {...field}
              readOnly={locked}
              onValueChange={field.onChange}
            />
          </FormControl>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const date = (name: 'startDate' | 'plannedEndDate', label: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="min-w-0 space-y-1">
          <DatePicker
            label={label}
            name={field.name}
            value={field.value}
            timeZone={businessTimeZone}
            error={fieldState.error?.message}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
          />
        </div>
      )}
    />
  );

  const shortcuts: { label: string; value: string | null }[] = [
    {
      label: t('contracts:suggestMonthsValue', { v0: 1 }),
      value: monthsOfRent(rentAmount, 1),
    },
    {
      label: t('contracts:suggestMonthsValue', { v0: 2 }),
      value: monthsOfRent(rentAmount, 2),
    },
    { label: t('contracts:noDeposit'), value: '0' },
  ];

  return (
    <Card className="min-w-0 p-card">
      {dialog === 'room' && (
        <RoomPickerDialog
          propertyId={propertyId}
          close={() => setDialog(undefined)}
          onPick={(picked) => {
            setRoom(choiceOfRoom(picked));
            form.setValue('roomId', picked.id, {
              shouldDirty: true,
              shouldValidate: true,
            });
            // The Room price is only a starting value; the Contract keeps its own.
            if (create && !form.getFieldState('rentAmount').isDirty)
              form.setValue('rentAmount', picked.currentRentalAmount);
          }}
        />
      )}
      {dialog === 'holder' && (
        <HolderPickerDialog
          propertyId={propertyId}
          close={() => setDialog(undefined)}
          onPick={(picked) => {
            setHolder({
              id: picked.id,
              fullName: picked.fullName,
              phone: picked.phone,
            });
            form.setValue('primaryContractHolderTenantId', picked.id, {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
        />
      )}
      <div className="grid gap-x-form gap-y-3 sm:grid-cols-2">
        <div className={cn('min-w-0', !create && 'sm:col-span-2')}>
          <FormField
            control={form.control}
            name="roomId"
            render={({ fieldState }) => (
              <PickerField
                label={t('contracts:room')}
                placeholder={t('contracts:selectARoom')}
                error={fieldState.error?.message ?? lockedText}
                disabled={locked}
                value={
                  room ? (
                    <>
                      <span className="font-medium">
                        {t('contracts:roomValue', { v0: room.code })}
                      </span>
                      <span className="text-muted-foreground">
                        {[
                          room.typeLabel,
                          t('contracts:peopleValue', { v0: room.capacity }),
                        ]
                          .filter(Boolean)
                          .map((part) => ` · ${part}`)
                          .join('')}
                      </span>
                    </>
                  ) : roomId ? (
                    t('contracts:selectedRoomNotLoaded')
                  ) : null
                }
                onOpen={() => setDialog('room')}
              />
            )}
          />
        </div>
        {create && (
          <div className="min-w-0 space-y-1">
            <FormField
              control={form.control}
              name="primaryContractHolderTenantId"
              render={({ fieldState }) => (
                <PickerField
                  label={t('contracts:primaryContractHolder')}
                  placeholder={t('contracts:pickHolder')}
                  error={fieldState.error?.message}
                  value={
                    holder ? (
                      <>
                        <span className="font-medium">{holder.fullName}</span>
                        {holder.phone && (
                          <span className="text-muted-foreground">
                            {` · ${holder.phone}`}
                          </span>
                        )}
                      </>
                    ) : null
                  }
                  onOpen={() => setDialog('holder')}
                />
              )}
            />
            <label className="flex items-center gap-2 py-1 text-body">
              <Checkbox
                checked={holderLives}
                onCheckedChange={(on) => onHolderLivesChange?.(on === true)}
              />
              {t('contracts:holderAlsoLives')}
            </label>
          </div>
        )}
        <div className="empty:hidden sm:col-span-2">
          <RoomContractsNote
            propertyId={propertyId}
            roomId={roomId}
            startDate={startDate}
            exceptContractId={contractId}
          />
        </div>

        {date('startDate', t('contracts:startDate'))}
        {date('plannedEndDate', t('contracts:plannedEndDate'))}

        {rent(t('contracts:rentAmountVnd'), lockedText)}
        {text('billingDay', t('contracts:billingDay'), {
          inputMode: 'numeric',
          maxLength: 2,
          placeholder: '1–31',
          title: t('contracts:billingDayPlaceholder'),
        })}

        <FormField
          control={form.control}
          name="chargeStartBasis"
          render={({ field }) => (
            <FormItem className="min-w-0 sm:col-span-2">
              <fieldset className="space-y-2">
                <legend className="text-body font-medium">
                  {t('contracts:chargeStartBasis')}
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

        <FormField
          control={form.control}
          name="agreedDepositAmount"
          render={({ field }) => (
            <FormItem className="min-w-0 sm:col-span-2">
              <FormLabel>{t('contracts:agreedDepositVnd')}</FormLabel>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <FormControl>
                  <MoneyInput
                    readOnly={locked}
                    className="w-full sm:w-72"
                    {...field}
                    onValueChange={(digits) => {
                      depositTouched.current = true;
                      field.onChange(digits);
                    }}
                  />
                </FormControl>
                {!locked && (
                  <div
                    role="group"
                    aria-label={t('contracts:suggestions')}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <span className="text-metadata text-muted-foreground">
                      {t('contracts:suggestions')}
                    </span>
                    {shortcuts.map((shortcut) => (
                      <button
                        key={shortcut.label}
                        type="button"
                        disabled={shortcut.value === null}
                        className="rounded-full border border-input px-2.5 py-0.5 text-metadata text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => {
                          depositTouched.current = true;
                          form.setValue(
                            'agreedDepositAmount',
                            shortcut.value ?? '',
                            { shouldDirty: true, shouldValidate: true },
                          );
                        }}
                      >
                        {shortcut.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <FormDescription>
                {lockedText ?? t('contracts:depositIsAgreedOnly')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {!showOther ? (
          <Button
            action="add"
            type="button"
            variant="secondary"
            className="justify-self-start sm:col-span-2"
            onClick={() => setShowOther(true)}
          >
            {t('contracts:addOtherTermsAndNote')}
          </Button>
        ) : (
          <>
            <FormField
              control={form.control}
              name="textTerms"
              render={({ field }) => (
                <FormItem className="min-w-0 sm:col-span-2">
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
                <FormItem className="min-w-0 sm:col-span-2">
                  <FormLabel>{t('contracts:note')}</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={2000} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
      </div>
    </Card>
  );
};
