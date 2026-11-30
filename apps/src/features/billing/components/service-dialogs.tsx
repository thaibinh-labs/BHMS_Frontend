import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { formatValidationIssue } from '@/lib/i18n/validation';

import { servicesApi } from '../api/billing';
import {
  chargeTimingValues,
  methodsFor,
  priceOf,
  seriesCreateSchema,
  serviceRenameSchema,
  versionCancelSchema,
  versionCreateSchema,
  versionUpdateSchema,
  type CalculationMethod,
  type ChargeTiming,
  type PolicySeries,
  type PolicyVersion,
  type Service,
} from '../api/billing-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  methodHelp,
  methodLabel,
  monthLabel,
  monthOf,
  priceUnit,
  timingHelp,
  timingLabel,
} from '../lib/billing-labels';

import {
  Labelled,
  MonthSelect,
  OptionCards,
  WriteProblem,
} from './billing-fields';

/** The first message of each field. */
const issues = <F extends string>(
  error: { issues: Parameters<typeof formatValidationIssue>[0][] },
  t: Translate,
) => {
  const next: Partial<Record<F, string>> = {};
  for (const issue of error.issues)
    next[issue.path?.[0] as F] ??= formatValidationIssue(issue, t);

  return next;
};

/** Cancel, then the dialog's own submit. */
const DialogButtons = ({
  busy,
  close,
  children,
}: {
  busy: boolean;
  close: () => void;
  children: React.ReactNode;
}) => {
  const t = useTranslate();

  return (
    <FormDialogFooter>
      <Button type="button" variant="outline" disabled={busy} onClick={close}>
        {t('common:cancel')}
      </Button>
      {children}
    </FormDialogFooter>
  );
};

/** Renames a service or one of its series; both take a name and the record's version. */
export const RenameDialog = ({
  propertyId,
  title,
  current,
  version,
  save,
  close,
}: {
  propertyId: string;
  title: string;
  current: string;
  version: number;
  save: (input: { name: string; version: number }) => Promise<unknown>;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const [name, setName] = React.useState(current);
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = serviceRenameSchema.safeParse({ name, version });

    if (!parsed.success) {
      setProblem(issues<'name'>(parsed.error, t).name);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() => save(parsed.data));
    if (outcome?.result) close();
  };

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:name')}
            error={problem ?? command.error?.fieldErrors.Name?.[0]}
          >
            <Input
              maxLength={100}
              value={name}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || name === current}
          >
            {t('common:save')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};

/** Another price list of the same service; its timing never changes afterwards. */
export const AddSeriesDialog = ({
  propertyId,
  service,
  close,
}: {
  propertyId: string;
  service: Service;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const [name, setName] = React.useState('');
  const [timing, setTiming] = React.useState<ChargeTiming>('arrears');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = seriesCreateSchema.safeParse({ name, timing });

    if (!parsed.success) {
      setProblem(issues<'name'>(parsed.error, t).name);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      servicesApi.addSeries(propertyId, service.id, parsed.data),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:addPriceSeries')}
      description={t('billing:addPriceSeriesHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:seriesName')}
            error={problem ?? command.error?.fieldErrors.Name?.[0]}
          >
            <Input
              maxLength={100}
              value={name}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </Labelled>
          <OptionCards
            legend={t('billing:chargeTiming')}
            name="timing"
            value={timing}
            onChange={setTiming}
            options={chargeTimingValues.map((value) => ({
              value,
              label: timingLabel(value, t),
              help: timingHelp(value, t),
            }))}
          />
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:addPriceSeries')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};

/** "From 12/2026 every Contract on this series pays 3.800 ₫ / kWh." */
const PublishEffect = ({
  service,
  series,
  month,
  method,
  amount,
}: {
  service: Service;
  series: PolicySeries;
  month: string;
  method: CalculationMethod;
  amount: string | number | null;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const digits = String(amount ?? '').replace(/[\s.,]/g, '');
  // While the amount is still being typed there is nothing sure to promise yet.
  if (
    priceOf(method) &&
    !(/^\d+$/.test(digits) && Number.isSafeInteger(Number(digits)))
  )
    return null;
  const price = priceOf(method)
    ? `${formatRent(digits, language)} ${priceUnit(method, service.category, t)}`
    : methodLabel(method, t);

  return (
    <ImpactNote
      changes={[]}
      notices={[
        t('billing:publishEffect', {
          month: monthLabel(month),
          series: series.name,
          price,
        }),
      ]}
    />
  );
};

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
        ...(parsed.success ? {} : issues<VersionField>(parsed.error, t)),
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
              <MonthSelect
                label={t('billing:fromMonth')}
                value={startMonth}
                around={today}
                onChange={setStartMonth}
                error={errors.startMonth ?? server('startMonth')}
              />
              <OptionCards
                legend={t('billing:calculationMethod')}
                name="method"
                value={method}
                onChange={setMethod}
                error={errors.method ?? server('method')}
                options={methods.map((value) => ({
                  value,
                  label: methodLabel(value, t),
                  help: methodHelp(value, t),
                }))}
              />
              {taken && (
                <Labelled
                  label={
                    taken === 'unitPrice'
                      ? t('billing:unitPriceIn', {
                          unit: priceUnit(method, service.category, t),
                        })
                      : t('billing:amountIn', {
                          unit: priceUnit(method, service.category, t),
                        })
                  }
                  error={errors[taken] ?? server(taken)}
                >
                  <Input
                    inputMode="numeric"
                    maxLength={20}
                    value={price}
                    aria-invalid={Boolean(errors[taken]) || undefined}
                    onChange={(event) => setPrice(event.target.value)}
                  />
                </Labelled>
              )}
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

/** Applies a draft price from its start month on. */
export const PublishDialog = ({
  propertyId,
  service,
  series,
  version,
  close,
}: {
  propertyId: string;
  service: Service;
  series: PolicySeries;
  version: PolicyVersion;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.exec(() =>
      servicesApi.publish(propertyId, service.id, version.id, version.version),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:applyPrice')}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <PublishEffect
            service={service}
            series={series}
            month={version.startMonth}
            method={version.method}
            amount={version.unitPrice ?? version.fixedAmount}
          />
          <WriteProblem
            title={t('billing:priceNotApplied')}
            error={command.error}
            fields={[]}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:applyPrice')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};

/** Withdraws an approved price that no finalized charge uses; the server refuses otherwise. */
export const CancelVersionDialog = ({
  propertyId,
  service,
  version,
  close,
}: {
  propertyId: string;
  service: Service;
  version: PolicyVersion;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = versionCancelSchema.safeParse({
      reason,
      version: version.version,
    });

    if (!parsed.success) {
      setProblem(issues<'reason'>(parsed.error, t).reason);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      servicesApi.cancel(propertyId, service.id, version.id, parsed.data),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:cancelPrice')}
      description={t('billing:cancelPriceHelp', {
        month: monthLabel(version.startMonth),
      })}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:reason')}
            error={problem ?? command.error?.fieldErrors.Reason?.[0]}
          >
            <Input
              maxLength={500}
              value={reason}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:priceNotCancelled')}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:cancelPrice')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
