import * as React from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { PageSection } from '@/components/layouts';
import { Button } from '@/components/ui/button';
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
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { tenantCreateHref } from '@/features/tenants/tenant-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { chargeStartBasisValues } from '../api/contract-contracts';
import type { ContractFormValues } from '../lib/contract-form-values';
import { chargeStartBasisLabel } from '../lib/contract-labels';

import { RoomPicker } from './room-picker';
import { TenantPicker } from './tenant-picker';

type TextField = keyof Pick<
  ContractFormValues,
  'rentAmount' | 'billingDay' | 'agreedDepositAmount' | 'textTerms' | 'note'
>;

/**
 * The inputs shared by the create form and the terms edit form. While a deposit
 * stands, the Room, the rent and the agreed deposit are read only: the server refuses
 * a change and names them, so the screen says so before the save.
 */
export const ContractTermFields = ({
  form,
  propertyId,
  mode,
  locked = false,
}: {
  form: UseFormReturn<ContractFormValues>;
  propertyId: string;
  mode: 'create' | 'edit';
  locked?: boolean;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const [expanded, setExpanded] = React.useState(mode === 'edit');
  const grid = 'grid gap-x-form gap-y-2 sm:grid-cols-2';
  const lockedText = locked ? t('contracts:lockedByDeposit') : undefined;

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
  const date = (name: 'startDate' | 'plannedEndDate', label: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePicker
          label={label}
          name={field.name}
          value={field.value}
          timeZone="Asia/Ho_Chi_Minh"
          error={fieldState.error?.message}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  );

  return (
    <>
      <PageSection title={t('contracts:rentalDetails')}>
        <div className={grid}>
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
                onChange={(roomId, room) => {
                  field.onChange(roomId);
                  // The Room price is only a starting value; the Contract keeps its own.
                  if (
                    mode === 'create' &&
                    room &&
                    !form.getFieldState('rentAmount').isDirty
                  )
                    form.setValue('rentAmount', room.currentRentalAmount);
                }}
              />
            )}
          />
          {mode === 'create' && (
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
          )}
          {date('startDate', t('contracts:startDate'))}
          {date('plannedEndDate', t('contracts:plannedEndDate'))}
          {text(
            'rentAmount',
            t('contracts:rentAmountVnd'),
            { inputMode: 'numeric', readOnly: locked },
            lockedText ??
              (mode === 'create'
                ? t('contracts:rentIsStoredInTheContract')
                : undefined),
          )}
        </div>
      </PageSection>

      {!expanded ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setExpanded(true)}
        >
          {t('contracts:addTerms')}
        </Button>
      ) : (
        <PageSection
          title={t('contracts:terms')}
          description={t('contracts:termsAreNeededBeforeSubmitting')}
        >
          <div className={grid}>
            {text('billingDay', t('contracts:billingDay'), {
              inputMode: 'numeric',
              maxLength: 2,
            })}
            <FormField
              control={form.control}
              name="chargeStartBasis"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('contracts:chargeStartBasis')}</FormLabel>
                  <Select
                    name={field.name}
                    value={field.value || SELECT_EMPTY_VALUE}
                    onValueChange={(value) =>
                      field.onChange(value === SELECT_EMPTY_VALUE ? '' : value)
                    }
                  >
                    <FormControl>
                      <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={SELECT_EMPTY_VALUE}>
                        {t('contracts:notSelected')}
                      </SelectItem>
                      {chargeStartBasisValues.map((value) => (
                        <SelectItem key={value} value={value}>
                          {chargeStartBasisLabel(value, t)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {text(
              'agreedDepositAmount',
              t('contracts:agreedDepositVnd'),
              { inputMode: 'numeric', readOnly: locked },
              lockedText ?? t('contracts:zeroIsAValidDeposit'),
            )}
            <FormField
              control={form.control}
              name="textTerms"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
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
                <FormItem className="sm:col-span-2">
                  <FormLabel>{t('contracts:note')}</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={2000} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PageSection>
      )}
    </>
  );
};
