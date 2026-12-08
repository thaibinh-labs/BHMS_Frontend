import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { z } from 'zod';

import { StatusBadge } from '@/components/data-display';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { DialogField, DialogForm, useDialogForm } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { isApiError, type ApiError } from '@/lib/api-error';
import { businessToday } from '@/lib/business-date';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import { billingKeys } from '../api/billing-keys';
import type { ChargeLine, ContractCharges } from '../api/charge-contracts';
import { chargesApi } from '../api/charges';
import type { Period, SheetRow } from '../api/period-contracts';
import { periodsApi } from '../api/periods';
import { servicesApi } from '../api/services';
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

type FigureValues = {
  date: string;
  readings: Record<string, string>;
  quantities: Record<string, string>;
  reason: string;
};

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
  const quantityOpen = open && !row.finalized;

  /** What a set of typed figures records: new figures, and changes to recorded ones. */
  const plan = (typed: FigureValues) => {
    const reading = (item: SheetRow) =>
      typed.readings[item.meterId]?.trim() ?? '';
    const quantity = (item: QuantityRow) =>
      typed.quantities[item.key]?.trim() ?? '';

    return {
      newReadings: metersOpen
        ? sheetRows.filter((item) => !item.readingId && reading(item))
        : [],
      changedReadings: metersOpen
        ? sheetRows.filter(
            (item) => item.readingId && reading(item) !== (item.value ?? ''),
          )
        : [],
      newQuantities: quantityOpen
        ? row.quantities.filter((item) => !item.usage && quantity(item))
        : [],
      changedQuantities: quantityOpen
        ? row.quantities.filter(
            (item) => item.usage && quantity(item) !== item.usage.quantity,
          )
        : [],
    };
  };

  /** Whole number, not below the previous reading. The server checks again. */
  const readingProblemOf = (item: SheetRow, value: string) => {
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

  /** Everything the figures must satisfy before a save, each on its own field. */
  const figureSchema = z
    .object({
      date: z.string(),
      readings: z.record(z.string(), z.string()),
      quantities: z.record(z.string(), z.string()),
      reason: z.string(),
    })
    .superRefine((typed, ctx) => {
      const { newReadings, changedReadings, newQuantities, changedQuantities } =
        plan(typed);
      const problem = (path: string[], message: string) =>
        ctx.addIssue({ code: 'custom', message, path });

      for (const item of [...newReadings, ...changedReadings]) {
        const message = readingProblemOf(
          item,
          typed.readings[item.meterId]?.trim() ?? '',
        );
        if (message) problem(['readings', item.meterId], message);
      }

      for (const item of [...newQuantities, ...changedQuantities])
        if (!whole(typed.quantities[item.key]?.trim() ?? ''))
          problem(['quantities', item.key], t('billing:enterAWholeQuantity'));

      if (newReadings.length || changedReadings.length) {
        if (
          typed.date < period.readingWindowStart ||
          typed.date > period.readingWindowEnd
        )
          problem(
            ['date'],
            t('billing:dateOutsideWindow', {
              from: format.date(period.readingWindowStart),
              to: format.date(period.readingWindowEnd),
            }),
          );
        else if (typed.date > today)
          problem(['date'], t('billing:dateCannotBeInTheFuture'));
      }

      if (
        changedReadings.length + changedQuantities.length &&
        !typed.reason.trim()
      )
        problem(['reason'], t('billing:reasonNeeded'));
    });

  const form = useDialogForm<FigureValues>({
    schema: figureSchema,
    defaultValues: {
      date:
        sheetRows.find((item) => item.readingDate)?.readingDate ??
        defaultDate(period, today),
      readings: Object.fromEntries(
        sheetRows.map((item) => [item.meterId, item.value ?? '']),
      ),
      quantities: Object.fromEntries(
        row.quantities.map((item) => [item.key, item.usage?.quantity ?? '']),
      ),
      reason: '',
    },
  });
  const typed = form.watch();
  const { date, readings, quantities } = typed;
  const fieldErrors = form.formState.errors;
  // Whether the submit that follows moves on to the next row.
  const andNext = React.useRef(false);
  const messageAt = (group: 'readings' | 'quantities', key: string) =>
    (fieldErrors[group] as Record<string, { message?: string }> | undefined)?.[
      key
    ]?.message;

  const typedReading = (item: SheetRow) => readings[item.meterId]?.trim() ?? '';
  const typedQuantity = (item: QuantityRow) =>
    quantities[item.key]?.trim() ?? '';

  const { newReadings, changedReadings, newQuantities, changedQuantities } =
    plan(typed);
  const corrections = changedReadings.length + changedQuantities.length;
  const changes = newReadings.length + newQuantities.length + corrections;
  const editable =
    (metersOpen && sheetRows.length > 0) ||
    (quantityOpen && row.quantities.length > 0);
  const charged = contract !== undefined && contract.charges.length > 0;
  const canFinalize =
    open && contract && !contract.finalized && contract.actualEndDate !== null;

  const readingProblem = (item: SheetRow) =>
    readingProblemOf(item, typedReading(item));

  const consumption = (item: SheetRow) => {
    const value = typedReading(item);
    if (!whole(value) || item.previousValue === null) return null;

    return String(BigInt(value) - BigInt(item.previousValue));
  };

  const submit = async (input: FigureValues) => {
    if (!changes) {
      if (andNext.current && next) next();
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
            reason: input.reason,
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
            reason: input.reason,
          }),
        );

      return failed;
    });
    if (!outcome?.result) return;

    // Every failure lands on a field, even one the reloaded row no longer shows.
    for (const [key, message] of Object.entries(outcome.result)) {
      const path =
        key === 'date' || key === 'reason'
          ? key
          : row.quantities.some((item) => item.key === key)
            ? (`quantities.${key}` as const)
            : (`readings.${key}` as const);
      form.setError(path, { type: 'server', message });
    }

    if (Object.keys(outcome.result).length) return;
    if (andNext.current && next) next();
    else close();
  };

  /** A whole-number field with its error under it, for a reading or a quantity. */
  const numberField = (
    key: string,
    label: string,
    value: string,
    change: (value: string) => void,
    problem: string | undefined,
    placeholder?: string,
  ) => (
    <>
      <Input
        aria-label={label}
        aria-invalid={Boolean(problem) || undefined}
        aria-describedby={problem ? `${key}-error` : undefined}
        inputMode="numeric"
        placeholder={placeholder}
        maxLength={18}
        className="ml-auto h-9 w-28 text-right tabular-nums"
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
              <Button
                action="add"
                type="button"
                variant="secondary"
                onClick={addMeter}
              >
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
                  form.setValue(`readings.${figure.row.meterId}`, value, {
                    shouldValidate: form.formState.isSubmitted,
                  }),
                messageAt('readings', figure.row.meterId) ??
                  readingProblem(figure.row),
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
      value === null ? '' : formatMoney(value, language);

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

  const groupRow = (label: string) => (
    <TableRow key={label}>
      <TableCell
        colSpan={4}
        className="h-auto bg-muted/50 py-1 text-metadata text-muted-foreground"
      >
        {label}
      </TableCell>
    </TableRow>
  );

  /** One quantity row, in the same columns as the Meters so every field lines up. */
  const quantityRow = (item: QuantityRow) => {
    const name = nameOf(item.line);
    const typed = typedQuantity(item);

    return (
      <TableRow key={item.key}>
        <TableCell className="font-medium">{name}</TableCell>
        <TableCell className="text-right text-muted-foreground">—</TableCell>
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
                  form.setValue(`quantities.${item.key}`, value, {
                    shouldValidate: form.formState.isSubmitted,
                  }),
                messageAt('quantities', item.key),
                // Left empty, a quantity is charged as zero.
                '0',
              )
            : item.usage
              ? format.reading(item.usage.quantity)
              : '—'}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {whole(typed) ? format.reading(typed) : '0'}
        </TableCell>
      </TableRow>
    );
  };

  // The charges in the order the figures are entered: electricity, water, then the rest.
  const rank = (line: ChargeLine) => {
    const category = serviceOf(line.serviceId)?.category;

    return category === 'electricity' ? 0 : category === 'water' ? 1 : 2;
  };

  /**
   * A metered or quantity charge as the typed figures would make it: their units times the
   * saved unit price. Null when nothing typed changes it; the server's figure stays the one
   * that counts once saved.
   */
  const estimate = (line: ChargeLine) => {
    if (line.unitPrice === null || !whole(line.unitPrice)) return null;
    let units: bigint;
    if (line.method === 'metered_room') {
      const utility = serviceOf(line.serviceId)?.category;
      // Units run from where this Contract's segment of the Meter starts, else the last reading.
      const used = sheetRows.flatMap((item) => {
        const value = typedReading(item);
        const from =
          line.segments.find((segment) => segment.meterId === item.meterId)
            ?.fromValue ?? item.previousValue;
        if (item.utility !== utility || !whole(value) || from === null)
          return [];

        return [{ meterId: item.meterId, units: BigInt(value) - BigInt(from) }];
      });
      if (!used.length || used.some((item) => item.units < 0n)) return null;
      const ids = new Set(used.map((item) => item.meterId));
      // A Meter replaced during the month keeps the units of its earlier segment.
      units =
        line.segments
          .filter((segment) => !ids.has(segment.meterId))
          .reduce((sum, segment) => sum + BigInt(segment.units), 0n) +
        used.reduce((sum, item) => sum + item.units, 0n);
    } else if (line.method === 'quantity') {
      const item = row.quantities.find(
        (other) => other.line.serviceId === line.serviceId,
      );
      if (!item) return null;
      const typed = typedQuantity(item);
      units = whole(typed) ? BigInt(typed) : 0n;
    } else return null;
    if (units === BigInt(line.quantity)) return null;

    return {
      quantity: String(units),
      amount: String(units * BigInt(line.unitPrice)),
    };
  };

  const charges = [...(contract?.charges ?? [])]
    .sort((a, b) => rank(a) - rank(b))
    .map((line) => {
      const typed = estimate(line);

      return typed
        ? { line: { ...line, ...typed }, estimated: true }
        : { line, estimated: false };
    });
  const estimated = charges.some((charge) => charge.estimated);
  const total = estimated
    ? String(
        charges.reduce((sum, charge) => sum + BigInt(charge.line.amount), 0n),
      )
    : contract?.total ?? '0';

  const shownKeys = new Set([
    ...sheetRows.map((item) => item.meterId),
    ...row.quantities.map((item) => item.key),
  ]);
  // A Meter that stopped meanwhile leaves the reloaded row, so its reason shows below.
  const unshown = (['readings', 'quantities'] as const).flatMap((group) =>
    Object.entries(
      (fieldErrors[group] as
        | Record<string, { message?: string }>
        | undefined) ?? {},
    ).filter(([key]) => !shownKeys.has(key)),
  );
  const busy = command.busy;

  return (
    <FormDialog
      title={t('billing:roomFiguresTitle', { room: rowLabel(row) })}
      busy={busy}
      close={close}
      size={charged ? 'xl' : 'lg'}
    >
      <DialogForm form={form} onSubmit={submit}>
        <FormDialogBody>
          {/* One grid with a header row, so both columns' headers share a height and their bodies start level. */}
          <div
            className={cn(
              'grid min-w-0 gap-x-section',
              charged && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
            )}
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-form pb-form pt-toolbar lg:col-start-1 lg:row-start-1">
              <div>
                <h3 className="text-body font-medium">
                  {t('billing:monthFigures')}
                </h3>
                <p className="text-metadata text-muted-foreground">
                  {t('billing:readingDays')}{' '}
                  {format.range(
                    period.readingWindowStart,
                    period.readingWindowEnd,
                  )}
                </p>
              </div>
              {metersOpen && sheetRows.length > 0 && (
                <div className="w-48">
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
                    error={fieldErrors.date?.message}
                    onValueChange={(next) =>
                      form.setValue('date', next, {
                        shouldValidate: form.formState.isSubmitted,
                      })
                    }
                  />
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-form lg:col-start-1 lg:row-start-2">
              {open && !metersOpen && sheetRows.length > 0 && (
                <Alert>
                  <AlertDescription>
                    {t('billing:readingWindowOpensOn', {
                      date: format.date(period.readingWindowStart),
                    })}
                  </AlertDescription>
                </Alert>
              )}
              {(row.meters.length > 0 || row.quantities.length > 0) && (
                <TableElement
                  aria-label={t('billing:monthFigures')}
                  className="min-w-[30rem]"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('billing:figureItem')}</TableHead>
                      <TableHead className="text-right">
                        {t('billing:before')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('billing:newOrQuantity')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('billing:used')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {row.meters.length > 0 && groupRow(t('billing:meters'))}
                    {row.meters.map(meterRow)}
                    {row.quantities.length > 0 &&
                      groupRow(t('billing:byQuantity'))}
                    {row.quantities.map(quantityRow)}
                  </TableBody>
                </TableElement>
              )}
              {corrections > 0 && (
                <DialogField
                  name="reason"
                  label={t('billing:correctionReason')}
                  hint={t('billing:correctionReasonHint', {
                    count: corrections,
                  })}
                >
                  {(field) => <Input maxLength={500} {...field} />}
                </DialogField>
              )}
            </div>
            {charged && (
              <>
                <div className="mt-section flex items-start justify-between gap-form rounded-t-card border-x border-t bg-muted/40 px-toolbar pb-form pt-toolbar lg:col-start-2 lg:row-start-1 lg:mt-0">
                  <div>
                    <h3 id="row-charges" className="text-body font-medium">
                      {contract.finalized
                        ? t('billing:chargesFinal')
                        : t('billing:chargesSoFar')}
                    </h3>
                    {!contract.finalized && (
                      <p className="text-metadata text-muted-foreground">
                        {estimated
                          ? t('billing:fromTypedFigures')
                          : t('billing:fromSavedFigures')}
                      </p>
                    )}
                  </div>
                  {changes > 0 && !estimated && (
                    <StatusBadge
                      label={t('billing:chargesStale')}
                      tone="warning"
                    />
                  )}
                </div>
                <div className="min-w-0 rounded-b-card border-x border-b bg-muted/40 px-toolbar pb-toolbar lg:col-start-2 lg:row-start-2">
                  <table
                    className="w-full text-body"
                    aria-labelledby="row-charges"
                  >
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">{t('billing:service')}</th>
                        <th scope="col">{t('billing:formula')}</th>
                        <th scope="col">{t('billing:amount')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {charges.map(({ line, estimated: changed }) => (
                        <tr
                          key={line.serviceId}
                          className={cn(changed && 'text-primary')}
                        >
                          <td className="py-2 pr-form font-medium">
                            {nameOf(line)}
                            {changed && (
                              <span className="sr-only">
                                {' '}
                                {t('billing:fromTypedFigures')}
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-form tabular-nums text-muted-foreground">
                            {reached(line)}
                          </td>
                          <td className="whitespace-nowrap py-2 text-right tabular-nums">
                            {formatMoney(line.amount, language)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-foreground/20">
                        <td colSpan={2} className="pt-toolbar font-medium">
                          {t('billing:total')}
                        </td>
                        <td className="whitespace-nowrap pt-toolbar text-right text-section-title tabular-nums">
                          {formatMoney(total, language)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}
          </div>
          {unshown.map(([key, error]) => (
            <p key={key} role="alert" className="text-body text-destructive">
              {error.message}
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
            action="close"
            type="button"
            disabled={busy}
            onClick={close}
          />
          {canFinalize && (
            <Button
              icon={buttonIcons.confirm}
              type="button"
              variant="secondary"
              disabled={busy || contract.blockers.length > 0}
              onClick={() => finalizeContract(contract)}
            >
              {t('billing:finalizeContract')}
            </Button>
          )}
          {editable && next && (
            <Button
              action="saveAndNext"
              type="submit"
              disabled={busy || command.forbidden}
              onClick={() => (andNext.current = true)}
            />
          )}
          {editable && (
            <Button
              action="save"
              type="submit"
              isLoading={busy}
              disabled={busy || command.forbidden}
              onClick={() => (andNext.current = false)}
            />
          )}
        </FormDialogFooter>
      </DialogForm>
    </FormDialog>
  );
};
