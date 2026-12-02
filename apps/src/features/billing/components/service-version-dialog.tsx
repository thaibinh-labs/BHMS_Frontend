import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import {
  methodsFor,
  priceOf,
  versionCreateSchema,
  versionUpdateSchema,
  type CalculationMethod,
  type PolicySeries,
  type PolicyVersion,
  type Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { monthOf } from '../lib/billing-labels';

import { PriceFields, WriteProblem } from './billing-fields';
import { BillingField, BillingForm, useBillingForm } from './billing-form';
import { PublishEffect } from './publish-effect';

type VersionValues = {
  startMonth: string;
  method: CalculationMethod;
  unitPrice: string | null;
  fixedAmount: string | null;
  note: string;
  reason: string;
  version?: number;
};

/** The month a new price most likely starts: the month after the latest one, or this month. */
const nextStartMonth = (series: PolicySeries, today: string) => {
  const latest = series.versions
    .filter((version) => version.status !== 'cancelled')
    .map((version) => version.startMonth)
    .sort()
    .at(-1);
  if (!latest || latest < today) return today;
  const [year, month] = latest.split('-').map(Number);

  return month === 12
    ? `${year + 1}-01`
    : `${year}-${String(month + 1).padStart(2, '0')}`;
};

/**
 * Adds a price to a series, or changes a draft or active one. The fields follow the
 * method: a unit price, a fixed amount, or nothing. Changing an approved price asks why.
 */
export const VersionDialog = ({
  propertyId,
  service,
  series,
  version,
  close,
}: {
  propertyId: string;
  service: Service;
  series: PolicySeries;
  version?: PolicyVersion;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const today = monthOf(businessToday());
  const methods = methodsFor(service.category, series.timing);
  /** Saved as a draft, but the publish that followed failed. */
  const [unpublished, setUnpublished] = React.useState(false);
  // Whether the submit that follows also applies the price.
  const publish = React.useRef(false);
  const initialMethod = version?.method ?? methods[0];
  const form = useBillingForm<VersionValues>({
    schema: version ? versionUpdateSchema : versionCreateSchema,
    defaultValues: {
      startMonth: version?.startMonth ?? nextStartMonth(series, today),
      method: initialMethod,
      unitPrice: version?.unitPrice ?? null,
      fixedAmount: version?.fixedAmount ?? null,
      note: version?.note ?? '',
      reason: '',
      ...(version ? { version: version.version } : {}),
    },
    error: command.error,
    serverFields: {
      StartMonth: 'startMonth',
      Method: 'method',
      UnitPrice: 'unitPrice',
      FixedAmount: 'fixedAmount',
      Note: 'note',
      Reason: 'reason',
    },
  });
  const values = form.watch();
  const { startMonth, method } = values;
  const errors = form.formState.errors;

  const approved = version?.status === 'active';
  const taken = priceOf(method);
  const price = (taken && values[taken]) || '';

  const changeMethod = (next: CalculationMethod) => {
    const nextTaken = priceOf(next);
    form.setValue('method', next);
    form.setValue('unitPrice', nextTaken === 'unitPrice' ? price : null);
    form.setValue('fixedAmount', nextTaken === 'fixedAmount' ? price : null);
  };

  const save = async (input: VersionValues) => {
    if (approved && !input.reason.trim()) {
      form.setError('reason', {
        message: t('billing:reasonRequiredForAnApprovedPrice'),
      });

      return;
    }

    const saved = await command.exec(() =>
      version
        ? servicesApi.updateVersion(propertyId, service.id, version.id, {
            ...input,
            version: version.version,
            reason: input.reason,
          })
        : servicesApi.addVersion(propertyId, service.id, series.id, input),
    );
    if (!saved?.result) return;
    if (!publish.current) return close();

    const published = await command.exec(() =>
      servicesApi.publish(
        propertyId,
        service.id,
        saved.result.id,
        saved.result.version,
      ),
    );
    if (published?.result) close();
    else setUnpublished(true);
  };

  return (
    <FormDialog
      title={version ? t('billing:editPrice') : t('billing:addPrice')}
      description={t('billing:priceOfSeries', { series: series.name })}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <BillingForm form={form} onSubmit={save}>
        <FormDialogBody>
          {unpublished ? (
            <Alert variant="warning">
              <AlertTitle>{t('billing:savedAsDraftNotApplied')}</AlertTitle>
              <AlertDescription>
                {command.error?.detail ??
                  command.error?.title ??
                  t('billing:applyItFromTheList')}
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <PriceFields
                category={service.category}
                methods={methods}
                method={method}
                onMethod={changeMethod}
                price={price}
                onPrice={(next) => taken && form.setValue(taken, next)}
                startMonth={startMonth}
                onStartMonth={(next) => form.setValue('startMonth', next)}
                aroundMonth={today}
                errors={{
                  method: errors.method?.message,
                  price: taken ? errors[taken]?.message : undefined,
                  startMonth: errors.startMonth?.message,
                }}
              />
              <BillingField name="note" label={t('billing:noteOptional')}>
                {(field) => <Textarea maxLength={500} rows={2} {...field} />}
              </BillingField>
              {approved && (
                <BillingField
                  name="reason"
                  label={t('billing:reasonForTheChange')}
                >
                  {(field) => <Input maxLength={500} {...field} />}
                </BillingField>
              )}
              {!approved && (
                <PublishEffect
                  service={service}
                  series={series}
                  month={startMonth}
                  method={method}
                  amount={taken ? price : null}
                />
              )}
              <WriteProblem
                title={t('billing:priceNotSaved')}
                error={command.error}
                fields={[
                  'StartMonth',
                  'Method',
                  'UnitPrice',
                  'FixedAmount',
                  'Note',
                  'Reason',
                ]}
              />
            </>
          )}
        </FormDialogBody>
        <FormDialogFooter>
          {unpublished ? (
            <Button icon={buttonIcons.cancel} type="button" onClick={close}>
              {t('common:close')}
            </Button>
          ) : (
            <>
              <Button
                icon={buttonIcons.cancel}
                type="button"
                variant="outline"
                disabled={command.busy}
                onClick={close}
              >
                {t('common:cancel')}
              </Button>
              <Button
                icon={buttonIcons.save}
                type="submit"
                variant={approved ? 'default' : 'outline'}
                isLoading={command.busy}
                disabled={command.busy || command.forbidden}
                onClick={() => (publish.current = false)}
              >
                {approved ? t('common:save') : t('billing:saveDraft')}
              </Button>
              {!approved && (
                <Button
                  icon={buttonIcons.save}
                  type="submit"
                  isLoading={command.busy}
                  disabled={command.busy || command.forbidden}
                  onClick={() => (publish.current = true)}
                >
                  {t('billing:saveAndApply')}
                </Button>
              )}
            </>
          )}
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};
