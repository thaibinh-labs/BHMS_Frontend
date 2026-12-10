import * as React from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { PageSection } from '@/components/layouts';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  FormControl,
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
import { businessTimeZone } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import {
  businessToday,
  documentTypeValues,
  genderValues,
} from '../api/tenant-contracts';
import type { TenantFormValues, TextPath } from '../lib/tenant-form-values';
import { documentTypeLabel, genderLabel } from '../lib/tenant-labels';

/** The profile inputs shared by the create and edit forms. */
export const TenantFormFields = ({
  form,
  canSensitive,
  onPhoneBlur,
  phoneWarning,
}: {
  form: UseFormReturn<TenantFormValues>;
  /** Hidden inputs stay blank, so the request carries no sensitive value. */
  canSensitive: boolean;
  onPhoneBlur?: () => void;
  phoneWarning?: React.ReactNode;
}) => {
  const t = useTranslate();
  const grid = 'grid gap-x-form gap-y-2 sm:grid-cols-2';

  const text = (
    name: TextPath,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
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
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const multiline = (name: TextPath, label: string, maxLength: number) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="sm:col-span-2">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea rows={3} maxLength={maxLength} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const choice = (
    name: TextPath,
    label: string,
    options: readonly { value: string; label: string }[],
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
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
                {t('tenants:notSelected')}
              </SelectItem>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const date = (name: TextPath, label: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePicker
          label={label}
          name={field.name}
          value={field.value}
          max={businessToday()}
          timeZone={businessTimeZone}
          error={fieldState.error?.message}
          disabled={field.disabled}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  );

  return (
    <>
      <PageSection title={t('tenants:basicInformation')}>
        <div className={grid}>
          {text('fullName', t('tenants:fullName'), {
            maxLength: 200,
            required: true,
          })}
          <div onBlur={onPhoneBlur}>
            {text('phone', t('tenants:phone'), {
              type: 'tel',
              maxLength: 50,
            })}
          </div>
          {text('email', t('tenants:email'), {
            type: 'email',
            maxLength: 254,
          })}
          {choice(
            'gender',
            t('tenants:gender'),
            genderValues.map((value) => ({
              value,
              label: genderLabel(value, t),
            })),
          )}
          {text('occupation', t('tenants:occupation'), { maxLength: 200 })}
          {text('workplaceOrSchool', t('tenants:workplaceOrSchool'), {
            maxLength: 300,
          })}
          {multiline('note', t('tenants:note'), 2000)}
        </div>
        {phoneWarning}
      </PageSection>

      <PageSection
        title={t('tenants:emergencyContact')}
        description={t('tenants:emergencyContactHelp')}
      >
        <div className={grid}>
          {text('emergencyContact.name', t('tenants:contactName'), {
            maxLength: 200,
          })}
          {text('emergencyContact.relationship', t('tenants:relationship'), {
            maxLength: 100,
          })}
          {text('emergencyContact.phone', t('tenants:contactPhone'), {
            type: 'tel',
            maxLength: 50,
          })}
          {text('emergencyContact.email', t('tenants:contactEmail'), {
            type: 'email',
            maxLength: 254,
          })}
        </div>
      </PageSection>

      {canSensitive && (
        <PageSection
          title={t('tenants:identityAndPersonalDetails')}
          description={t('tenants:identityDocumentHelp')}
        >
          <div className={grid}>
            {date('dateOfBirth', t('tenants:dateOfBirth'))}
            {multiline('permanentAddress', t('tenants:permanentAddress'), 1000)}
            {choice(
              'identityDocument.type',
              t('tenants:documentType'),
              documentTypeValues.map((value) => ({
                value,
                label: documentTypeLabel(value, t),
              })),
            )}
            {text('identityDocument.number', t('tenants:documentNumber'), {
              maxLength: 100,
            })}
            {date('identityDocument.issueDate', t('tenants:issueDate'))}
            {text('identityDocument.issuePlace', t('tenants:issuePlace'), {
              maxLength: 300,
            })}
          </div>
        </PageSection>
      )}
    </>
  );
};
