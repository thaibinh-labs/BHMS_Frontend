import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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

import {
  fieldIssues,
  Labelled,
  PriceFields,
  WriteProblem,
} from './billing-fields';
import { PublishEffect } from './publish-effect';

type VersionField =
  | 'startMonth'
  | 'method'
  | 'unitPrice'
  | 'fixedAmount'
  | 'note'
  | 'reason';
const versionServerFields: Record<string, VersionField> = {
  StartMonth: 'startMonth',
  Method: 'method',
  UnitPrice: 'unitPrice',
  FixedAmount: 'fixedAmount',
  Note: 'note',
  Reason: 'reason',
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
  const [startMonth, setStartMonth] = React.useState(
    version?.startMonth ?? nextStartMonth(series, today),
  );
  const [method, setMethod] = React.useState<CalculationMethod>(
    version?.method ?? methods[0],
  );
  const [price, setPrice] = React.useState(
    version?.unitPrice ?? version?.fixedAmount ?? '',
  );
  const [note, setNote] = React.useState(version?.note ?? '');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<VersionField, string>>
  >({});
  /** Saved as a draft, but the publish that followed failed. */
  const [unpublished, setUnpublished] = React.useState(false);

  const approved = version?.status === 'active';
  const taken = priceOf(method);
  const input = {
    startMonth,
    method,
    unitPrice: taken === 'unitPrice' ? price : null,
    fixedAmount: taken === 'fixedAmount' ? price : null,
    note,
  };

  const save = async (publish: boolean) => {
    const parsed = version
      ? versionUpdateSchema.safeParse({
          ...input,
          version: version.version,
          reason,
        })
      : versionCreateSchema.safeParse(input);
    const missingReason = approved && !reason.trim();

    if (!parsed.success || missingReason) {
      setErrors({
        ...(parsed.success ? {} : fieldIssues<VersionField>(parsed.error, t)),
        ...(missingReason
          ? { reason: t('billing:reasonRequiredForAnApprovedPrice') }
          : {}),
      });

      return;
    }

    setErrors({});

    const saved = await command.exec(() =>
      version
        ? servicesApi.updateVersion(propertyId, service.id, version.id, {
            ...input,
            version: version.version,
            reason,
          })
        : servicesApi.addVersion(propertyId, service.id, series.id, input),
    );
    if (!saved?.result) return;
    if (!publish) return close();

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

  const server = (field: VersionField) =>
    Object.entries(versionServerFields)
      .filter(([, value]) => value === field)
      .map(([key]) => command.error?.fieldErrors[key]?.[0])
      .find(Boolean);

  return (
    <FormDialog
      title={version ? t('billing:editPrice') : t('billing:addPrice')}
      description={t('billing:priceOfSeries', { series: series.name })}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          void save(false);
        }}
      >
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
                onMethod={setMethod}
                price={price}
                onPrice={setPrice}
                startMonth={startMonth}
                onStartMonth={setStartMonth}
                aroundMonth={today}
                errors={{
                  method: errors.method ?? server('method'),
                  price: taken ? errors[taken] ?? server(taken) : undefined,
                  startMonth: errors.startMonth ?? server('startMonth'),
                }}
              />
              <Labelled
                label={t('billing:noteOptional')}
                error={errors.note ?? server('note')}
              >
                <Textarea
                  maxLength={500}
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </Labelled>
              {approved && (
                <Labelled
                  label={t('billing:reasonForTheChange')}
                  error={errors.reason ?? server('reason')}
                >
                  <Input
                    maxLength={500}
                    value={reason}
                    aria-invalid={Boolean(errors.reason) || undefined}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </Labelled>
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
                fields={Object.keys(versionServerFields)}
              />
            </>
          )}
        </FormDialogBody>
        <FormDialogFooter>
          {unpublished ? (
            <Button type="button" onClick={close}>
              {t('common:close')}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={command.busy}
                onClick={close}
              >
                {t('common:cancel')}
              </Button>
              <Button
                type="submit"
                variant={approved ? 'default' : 'outline'}
                isLoading={command.busy}
                disabled={command.busy || command.forbidden}
              >
                {approved ? t('common:save') : t('billing:saveDraft')}
              </Button>
              {!approved && (
                <Button
                  type="button"
                  isLoading={command.busy}
                  disabled={command.busy || command.forbidden}
                  onClick={() => void save(true)}
                >
                  {t('billing:saveAndApply')}
                </Button>
              )}
            </>
          )}
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
