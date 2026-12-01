import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { isApiError, type ApiError } from '@/lib/api-error';
import { businessToday } from '@/lib/business-date';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import { chargesApi, periodsApi, servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import type { ChargeLine, ContractCharges } from '../api/charge-contracts';
import type { Period, SheetRow } from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  methodLabel,
  readingUnit,
  rejectionLabel,
  utilityLabel,
} from '../lib/billing-labels';
import {
  rowLabel,
  type FigureRow,
  type MeterFigure,
  type QuantityRow,
} from '../lib/month-figures';
import { useBillingFormat } from '../lib/use-billing-format';

import { Labelled } from './billing-fields';

const whole = (value: string) => /^\d+$/.test(value.trim());

/** Today when it is inside the window; otherwise the window's nearest end. */
const defaultDate = (period: Period, today: string) =>
  today < period.readingWindowStart
    ? period.readingWindowStart
    : today > period.readingWindowEnd
      ? period.readingWindowEnd
      : today;

/** The message a failed write leaves on its field. */
const problemOf = (error: ApiError, field: string) =>
  error.fieldErrors[field]?.[0] ?? error.detail ?? error.title;

const figureRowClass =
  'grid grid-cols-[minmax(0,1fr)_8rem_6rem] items-center gap-x-form gap-y-1 p-3';

/**
 * Everything one row of the month needs, in one place: the Meter readings with a shared date,
 * the Contract's quantities and the charges they lead to. Changing a recorded figure needs a
 * reason. The server takes new readings in one request and every other change on its own, so
 * a failure stays on its field while the rest is saved.
 */
export const FiguresDialog = ({
  propertyId,
  period,
  row,
  canWrite,
  next,
  addMeter,
  finalizeContract,
  close,
}: {
  propertyId: string;
  period: Period;
  row: FigureRow;
  canWrite: boolean;
  /** Opens the next row that still misses a figure, when there is one. */
  next?: () => void;
  addMeter: () => void;
  finalizeContract: (contract: ContractCharges) => void;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const { actor } = useSession();
  const command = useBillingWriteCommand(propertyId);
  const today = businessToday();
  const open = canWrite && period.status === 'open';
  const metersOpen = open && today >= period.readingWindowStart;
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const serviceOf = (serviceId: string) =>
    services.data?.find((service) => service.id === serviceId);
  const nameOf = (line: ChargeLine) =>
    serviceOf(line.serviceId)?.name ?? line.serviceCode;

  const { contract } = row;
  const sheetRows = row.meters.flatMap((figure) =>
    figure.kind === 'reading' ? [figure.row] : [],
  );
  const [date, setDate] = React.useState(
    sheetRows.find((item) => item.readingDate)?.readingDate ??
      defaultDate(period, today),
  );
  const [readings, setReadings] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      sheetRows.map((item) => [item.meterId, item.value ?? '']),
    ),
  );
  const [quantities, setQuantities] = React.useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        row.quantities.map((item) => [item.key, item.usage?.quantity ?? '']),
      ),
  );
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const quantityOpen = open && !row.finalized;
  const typedReading = (item: SheetRow) => readings[item.meterId]?.trim() ?? '';
  const typedQuantity = (item: QuantityRow) =>
    quantities[item.key]?.trim() ?? '';

  const newReadings = metersOpen
    ? sheetRows.filter((item) => !item.readingId && typedReading(item))
    : [];
  const changedReadings = metersOpen
    ? sheetRows.filter(
        (item) => item.readingId && typedReading(item) !== (item.value ?? ''),
      )
    : [];
  const newQuantities = quantityOpen
    ? row.quantities.filter((item) => !item.usage && typedQuantity(item))
    : [];
  const changedQuantities = quantityOpen
    ? row.quantities.filter(
        (item) => item.usage && typedQuantity(item) !== item.usage.quantity,
      )
    : [];
  const corrections = changedReadings.length + changedQuantities.length;
  const changes = newReadings.length + newQuantities.length + corrections;
  const editable =
    (metersOpen && sheetRows.length > 0) ||
    (quantityOpen && row.quantities.length > 0);
  const canFinalize =
    open && contract && !contract.finalized && contract.actualEndDate !== null;

  /** Whole number, not below the previous reading. The server checks again. */
  const readingProblem = (item: SheetRow) => {
    const value = typedReading(item);
    if (!value) return undefined;
    if (!whole(value)) return t('billing:enterAWholeReading');
    if (
      item.previousValue !== null &&
      BigInt(value) < BigInt(item.previousValue)
    )
      return t('billing:readingBelowPrevious', {
        value: format.reading(item.previousValue),
      });

    return undefined;
  };

  const consumption = (item: SheetRow) => {
    const value = typedReading(item);
    if (!whole(value) || item.previousValue === null) return null;

    return String(BigInt(value) - BigInt(item.previousValue));
  };

  const save = async (andNext: boolean) => {
    const local: Record<string, string> = {};

    for (const item of [...newReadings, ...changedReadings]) {
      const problem = readingProblem(item);
      if (problem) local[item.meterId] = problem;
    }

    for (const item of [...newQuantities, ...changedQuantities])
      if (!whole(typedQuantity(item)))
        local[item.key] = t('billing:enterAWholeQuantity');

    if (newReadings.length || changedReadings.length) {
      if (date < period.readingWindowStart || date > period.readingWindowEnd)
        local.date = t('billing:dateOutsideWindow', {
          from: format.date(period.readingWindowStart),
          to: format.date(period.readingWindowEnd),
        });
      else if (date > today) local.date = t('billing:dateCannotBeInTheFuture');
    }

    if (corrections && !reason.trim()) local.reason = t('billing:reasonNeeded');
    setErrors(local);
    if (Object.keys(local).length) return;

    if (!changes) {
      if (andNext && next) next();
      else close();

      return;
    }

    const outcome = await command.exec(async () => {
      const failed: Record<string, string> = {};

      const attempt = async (
        key: string,
        field: string,
        work: () => Promise<unknown>,
      ) => {
        try {
          await work();
        } catch (cause) {
          if (!isApiError(cause)) throw cause;
          failed[key] = problemOf(cause, field);
        }
      };

      if (newReadings.length)
        await attempt('date', 'Readings', async () => {
          const result = await periodsApi.record(
            propertyId,
            period.id,
            newReadings.map((item) => ({
              meterId: item.meterId,
              readingDate: date,
              value: typedReading(item),
            })),
          );
          for (const rejected of result.rejected)
            failed[rejected.meterId] = rejectionLabel(rejected.reason, t);
        });
      for (const item of changedReadings)
        await attempt(item.meterId, 'Value', () =>
          periodsApi.correct(propertyId, item.readingId!, {
            readingDate: date,
            value: typedReading(item),
            reason,
          }),
        );
      for (const item of newQuantities)
        await attempt(item.key, 'Quantity', () =>
          chargesApi.recordUsage(propertyId, period.id, {
            contractId: item.contract.contractId,
            serviceId: item.line.serviceId,
            quantity: typedQuantity(item),
          }),
        );
      for (const item of changedQuantities)
        await attempt(item.key, 'Quantity', () =>
          chargesApi.correctUsage(propertyId, period.id, item.usage!.id, {
            quantity: typedQuantity(item),
            reason,
          }),
        );

      return failed;
    });
    if (!outcome?.result) return;
    setErrors(outcome.result);
    if (Object.keys(outcome.result).length) return;
    if (andNext && next) next();
    else close();
  };

  /** One Meter line: the reading entered here, the reading a move-out closed on, or none yet. */
  const meterLine = (figure: MeterFigure) => {
    const unit = readingUnit(figure.utility);
    const name = utilityLabel(figure.utility, t);

    if (figure.kind === 'no_meter')
      return (
        <li key={`no-meter:${figure.utility}`} className={figureRowClass}>
          <div className="min-w-0">
            <p className="font-medium">{name}</p>
            <p className="text-metadata text-muted-foreground">
              {t('billing:noMetersYet')}
            </p>
          </div>
          <span className="col-span-2 text-right">
            {canWrite && (
              <Button type="button" variant="outline" onClick={addMeter}>
                {t('billing:addMeter')}
              </Button>
            )}
          </span>
        </li>
      );

    if (figure.kind === 'closed')
      return (
        <li key={`closed:${figure.utility}`} className={figureRowClass}>
          <div className="min-w-0">
            <p className="font-medium">{name}</p>
            <p className="text-metadata text-muted-foreground">
              {t('billing:closedOnMoveOut')}
            </p>
          </div>
          <span className="text-right tabular-nums">
            {format.reading(figure.value)}
          </span>
          <span className="text-right tabular-nums text-muted-foreground">
            +{format.reading(figure.units)} {unit}
          </span>
        </li>
      );

    const item = figure.row;
    const problem = errors[item.meterId] ?? readingProblem(item);
    const used = consumption(item);
    const errorId = `${item.meterId}-error`;

    return (
      <li key={item.meterId} className={figureRowClass}>
        <div className="min-w-0">
          <p className="font-medium">
            {name} · {item.meterCode}
          </p>
          <p className="text-metadata text-muted-foreground">
            {item.previousValue === null
              ? t('billing:noPreviousReading')
              : t('billing:previousReadingOn', {
                  value: format.reading(item.previousValue),
                  unit,
                  date: item.previousReadingDate
                    ? format.date(item.previousReadingDate)
                    : '—',
                })}
          </p>
        </div>
        {metersOpen ? (
          <Input
            aria-label={t('billing:newReadingOf', { utility: name })}
            aria-invalid={Boolean(problem) || undefined}
            aria-describedby={problem ? errorId : undefined}
            inputMode="numeric"
            maxLength={18}
            className="text-right tabular-nums"
            value={readings[item.meterId] ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              setReadings((current) => ({
                ...current,
                [item.meterId]: value,
              }));
            }}
          />
        ) : (
          <span className="text-right tabular-nums">
            {item.value === null ? '—' : format.reading(item.value)}
          </span>
        )}
        <span
          className={cn(
            'text-right tabular-nums text-muted-foreground',
            used?.startsWith('-') && 'text-destructive',
          )}
        >
          {used === null ? '—' : `+${format.reading(used)} ${unit}`}
        </span>
        {problem && (
          <p id={errorId} className="col-span-3 text-metadata text-destructive">
            {problem}
          </p>
        )}
      </li>
    );
  };

  /** How a charge was reached, in the words of its method: "45 kWh × 3.500 ₫". */
  const reached = (line: ChargeLine) => {
    const money = (value: string | null) =>
      value === null ? '' : formatRent(value, language);

    switch (line.method) {
      case 'metered_room':
        return `${format.reading(line.quantity)} ${readingUnit(
          serviceOf(line.serviceId)?.category === 'water'
            ? 'water'
            : 'electricity',
        )} × ${money(line.unitPrice)}`;
      case 'quantity':
        return `${format.reading(line.quantity)} × ${money(line.unitPrice)}`;
      case 'fixed_per_room':
        return `${t('billing:daysOfMonth', {
          days: line.chargeableDays,
          month: line.daysInMonth,
        })} × ${money(line.fixedAmount)}`;
      case 'fixed_per_person':
        return `${t('billing:personDaysOfMonth', {
          days: line.occupantDays,
          month: line.daysInMonth,
        })} × ${money(line.fixedAmount)}`;
      default:
        return methodLabel(line.method, t);
    }
  };

  const shownKeys = new Set([
    ...sheetRows.map((item) => item.meterId),
    ...row.quantities.map((item) => item.key),
    ...(corrections > 0 ? ['reason'] : []),
    ...(metersOpen && sheetRows.length ? ['date'] : []),
  ]);
  const busy = command.busy;

  return (
    <FormDialog
      title={t('billing:roomFiguresTitle', { room: rowLabel(row) })}
      busy={busy}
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
          {metersOpen && sheetRows.length > 0 && (
            <div className="sm:w-56">
              <DatePicker
                label={t('billing:readingDate')}
                name="readingDate"
                value={date}
                max={
                  today < period.readingWindowEnd
                    ? today
                    : period.readingWindowEnd
                }
                timeZone="Asia/Ho_Chi_Minh"
                error={errors.date}
                onValueChange={setDate}
              />
            </div>
          )}
          {row.meters.length > 0 && (
            <section className="space-y-form" aria-labelledby="row-meters">
              <h3 id="row-meters" className="text-body font-medium">
                {t('billing:meters')}
              </h3>
              {open && !metersOpen && sheetRows.length > 0 && (
                <Alert>
                  <AlertDescription>
                    {t('billing:readingWindowOpensOn', {
                      date: format.date(period.readingWindowStart),
                    })}
                  </AlertDescription>
                </Alert>
              )}
              <ul className="divide-y rounded-card border">
                {row.meters.map(meterLine)}
              </ul>
            </section>
          )}
          {row.quantities.length > 0 && (
            <section className="space-y-form" aria-labelledby="row-quantities">
              <h3 id="row-quantities" className="text-body font-medium">
                {t('billing:serviceQuantities')}
              </h3>
              <ul className="divide-y rounded-card border">
                {row.quantities.map((item) => {
                  const name = nameOf(item.line);
                  const problem = errors[item.key];
                  const errorId = `${item.key}-error`;

                  return (
                    <li key={item.key} className={figureRowClass}>
                      <div className="min-w-0">
                        <p className="font-medium">{name}</p>
                        {item.line.unitPrice !== null && (
                          <p className="text-metadata text-muted-foreground">
                            {formatRent(item.line.unitPrice, language)}
                          </p>
                        )}
                      </div>
                      {quantityOpen ? (
                        <Input
                          aria-label={t('billing:quantityOfService', {
                            service: name,
                            contract: item.contract.contractCode,
                          })}
                          aria-invalid={Boolean(problem) || undefined}
                          aria-describedby={problem ? errorId : undefined}
                          inputMode="numeric"
                          maxLength={18}
                          className="text-right tabular-nums"
                          value={quantities[item.key] ?? ''}
                          onChange={(event) => {
                            const value = event.target.value;
                            setQuantities((current) => ({
                              ...current,
                              [item.key]: value,
                            }));
                          }}
                        />
                      ) : (
                        <span className="text-right tabular-nums">
                          {item.usage
                            ? format.reading(item.usage.quantity)
                            : '—'}
                        </span>
                      )}
                      <span />
                      {problem && (
                        <p
                          id={errorId}
                          className="col-span-3 text-metadata text-destructive"
                        >
                          {problem}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {contract && contract.charges.length > 0 && (
            <section className="space-y-form" aria-labelledby="row-charges">
              <h3 id="row-charges" className="text-body font-medium">
                {contract.finalized
                  ? t('billing:chargesFinal')
                  : t('billing:chargesSoFar')}
              </h3>
              <ul className="divide-y rounded-card border">
                {contract.charges.map((line) => (
                  <li
                    key={line.serviceId}
                    className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-form gap-y-1 p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{nameOf(line)}</p>
                      <p className="text-metadata tabular-nums text-muted-foreground">
                        {reached(line)}
                      </p>
                    </div>
                    <span className="tabular-nums">
                      {formatRent(line.amount, language)}
                    </span>
                  </li>
                ))}
                <li className="flex justify-between gap-form p-3 font-medium">
                  <span>{t('billing:total')}</span>
                  <span className="tabular-nums">
                    {formatRent(contract.total, language)}
                  </span>
                </li>
              </ul>
            </section>
          )}
          {corrections > 0 && (
            <Labelled
              label={t('billing:correctionReason')}
              hint={t('billing:correctionReasonHint', { count: corrections })}
              error={errors.reason}
            >
              <Input
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </Labelled>
          )}
          {/* A Meter that stopped meanwhile leaves the reloaded row, so its reason shows here. */}
          {Object.entries(errors)
            .filter(([key]) => !shownKeys.has(key))
            .map(([key, message]) => (
              <p key={key} role="alert" className="text-body text-destructive">
                {message}
              </p>
            ))}
          {command.error && (
            <p role="alert" className="text-body text-destructive">
              {command.error.detail ?? command.error.title}
            </p>
          )}
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={close}
          >
            {editable ? t('common:cancel') : t('common:close')}
          </Button>
          {canFinalize && (
            <Button
              type="button"
              variant="outline"
              disabled={busy || contract.blockers.length > 0}
              onClick={() => finalizeContract(contract)}
            >
              {t('billing:finalizeContract')}
            </Button>
          )}
          {editable && next && (
            <Button
              type="button"
              variant="outline"
              disabled={busy || command.forbidden}
              onClick={() => void save(true)}
            >
              {t('billing:saveAndNext')}
            </Button>
          )}
          {editable && (
            <Button
              type="submit"
              isLoading={busy}
              disabled={busy || command.forbidden}
            >
              {t('common:save')}
            </Button>
          )}
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
