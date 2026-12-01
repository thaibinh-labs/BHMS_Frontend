import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import {
  TableBody,
  TableCell,
  TableElement,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  const charged = contract !== undefined && contract.charges.length > 0;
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

  /** A whole-number field with its error under it, for a reading or a quantity. */
  const numberField = (
    key: string,
    label: string,
    value: string,
    change: (value: string) => void,
    problem: string | undefined,
  ) => (
    <>
      <Input
        aria-label={label}
        aria-invalid={Boolean(problem) || undefined}
        aria-describedby={problem ? `${key}-error` : undefined}
        inputMode="numeric"
        maxLength={18}
        className="ml-auto w-32 text-right tabular-nums"
        value={value}
        onChange={(event) => change(event.target.value)}
      />
      {problem && (
        <p
          id={`${key}-error`}
          className="mt-1 text-right text-metadata text-destructive"
        >
          {problem}
        </p>
      )}
    </>
  );

  /**
   * One Meter row: the previous reading for reference, the new one, and what was used between.
   * A Contract that moved out shows the readings its charge was computed from.
   */
  const meterRow = (figure: MeterFigure) => {
    const unit = readingUnit(figure.utility);
    const name = utilityLabel(figure.utility, t);

    if (figure.kind === 'no_meter')
      return (
        <TableRow key={`no-meter:${figure.utility}`}>
          <TableCell className="font-medium">{name}</TableCell>
          <TableCell colSpan={3} className="text-right">
            <span className="mr-form text-muted-foreground">
              {t('billing:noMetersYet')}
            </span>
            {canWrite && (
              <Button type="button" variant="outline" onClick={addMeter}>
                {t('billing:addMeter')}
              </Button>
            )}
          </TableCell>
        </TableRow>
      );

    const [previous, previousDate, current, used] =
      figure.kind === 'closed'
        ? [figure.from, null, figure.value, figure.units]
        : [
            figure.row.previousValue,
            figure.row.previousReadingDate,
            figure.row.value,
            consumption(figure.row),
          ];

    return (
      <TableRow
        key={
          figure.kind === 'closed'
            ? `closed:${figure.utility}`
            : figure.row.meterId
        }
      >
        <TableCell>
          <p className="font-medium">{name}</p>
          <p className="text-metadata text-muted-foreground">
            {figure.kind === 'closed'
              ? t('billing:closedOnMoveOut')
              : figure.row.meterCode}
          </p>
        </TableCell>
        <TableCell className="text-right tabular-nums text-muted-foreground">
          {previous === null ? '—' : format.reading(previous)}
          {previousDate && (
            <p className="text-metadata">{format.date(previousDate)}</p>
          )}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {figure.kind === 'reading' && metersOpen
            ? numberField(
                figure.row.meterId,
                t('billing:newReadingOf', { utility: name }),
                readings[figure.row.meterId] ?? '',
                (value) =>
                  setReadings((current) => ({
                    ...current,
                    [figure.row.meterId]: value,
                  })),
                errors[figure.row.meterId] ?? readingProblem(figure.row),
              )
            : current === null
              ? '—'
              : format.reading(current)}
        </TableCell>
        <TableCell
          className={cn(
            'whitespace-nowrap text-right tabular-nums',
            used?.startsWith('-') && 'text-destructive',
          )}
        >
          {used === null ? '—' : `${format.reading(used)} ${unit}`}
        </TableCell>
      </TableRow>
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
      size={charged ? 'xl' : 'lg'}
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
          <div
            className={cn(
              'grid min-w-0 gap-section',
              charged && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
            )}
          >
            <div className="min-w-0 space-y-form">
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
              {open && !metersOpen && sheetRows.length > 0 && (
                <Alert>
                  <AlertDescription>
                    {t('billing:readingWindowOpensOn', {
                      date: format.date(period.readingWindowStart),
                    })}
                  </AlertDescription>
                </Alert>
              )}
              {row.meters.length > 0 && (
                <TableElement
                  aria-label={t('billing:meters')}
                  className="min-w-[30rem]"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('billing:meters')}</TableHead>
                      <TableHead className="text-right">
                        {t('billing:previousReading')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('billing:newReading')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('billing:consumption')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>{row.meters.map(meterRow)}</TableBody>
                </TableElement>
              )}
              {row.quantities.length > 0 && (
                <TableElement
                  aria-label={t('billing:serviceQuantities')}
                  className="min-w-0"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('billing:service')}</TableHead>
                      <TableHead className="text-right">
                        {t('billing:quantity')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {row.quantities.map((item) => {
                      const name = nameOf(item.line);

                      return (
                        <TableRow key={item.key}>
                          <TableCell className="font-medium">{name}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {quantityOpen
                              ? numberField(
                                  item.key,
                                  t('billing:quantityOfService', {
                                    service: name,
                                    contract: item.contract.contractCode,
                                  }),
                                  quantities[item.key] ?? '',
                                  (value) =>
                                    setQuantities((current) => ({
                                      ...current,
                                      [item.key]: value,
                                    })),
                                  errors[item.key],
                                )
                              : item.usage
                                ? format.reading(item.usage.quantity)
                                : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </TableElement>
              )}
              {corrections > 0 && (
                <Labelled
                  label={t('billing:correctionReason')}
                  hint={t('billing:correctionReasonHint', {
                    count: corrections,
                  })}
                  error={errors.reason}
                >
                  <Input
                    maxLength={500}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </Labelled>
              )}
            </div>
            {charged && (
              <section
                className="min-w-0 space-y-form"
                aria-labelledby="row-charges"
              >
                <h3 id="row-charges" className="text-body font-medium">
                  {contract.finalized
                    ? t('billing:chargesFinal')
                    : t('billing:chargesSoFar')}
                </h3>
                <TableElement
                  aria-label={t('billing:chargesSoFar')}
                  className="min-w-0"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('billing:service')}</TableHead>
                      <TableHead>{t('billing:formula')}</TableHead>
                      <TableHead className="text-right">
                        {t('billing:amount')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contract.charges.map((line) => (
                      <TableRow key={line.serviceId}>
                        <TableCell className="font-medium">
                          {nameOf(line)}
                        </TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {reached(line)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          {formatRent(line.amount, language)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={2}>{t('billing:total')}</TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatRent(contract.total, language)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </TableElement>
              </section>
            )}
          </div>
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
