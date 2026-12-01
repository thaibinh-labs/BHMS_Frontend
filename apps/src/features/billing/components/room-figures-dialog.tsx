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
import type { Period, SheetRow } from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  readingUnit,
  rejectionLabel,
  utilityLabel,
} from '../lib/billing-labels';
import type { QuantityRow, RoomFigures } from '../lib/month-figures';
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
 * Every figure one Room needs this month, entered and corrected in one place: the Meter
 * readings with a shared date, and each Contract's quantities. Changing a recorded figure
 * needs a reason. The server takes new readings in one request and every other change on its
 * own, so a failure stays on its field while the rest is saved.
 */
export const RoomFiguresDialog = ({
  propertyId,
  period,
  room,
  canWrite,
  next,
  close,
}: {
  propertyId: string;
  period: Period;
  room: RoomFigures;
  canWrite: boolean;
  /** Opens the next Room that still misses a figure, when there is one. */
  next?: () => void;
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
  const nameOf = (row: QuantityRow) =>
    services.data?.find((service) => service.id === row.line.serviceId)?.name ??
    row.line.serviceCode;

  const [date, setDate] = React.useState(
    room.meters.find((row) => row.readingDate)?.readingDate ??
      defaultDate(period, today),
  );
  const [readings, setReadings] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      room.meters.map((row) => [row.meterId, row.value ?? '']),
    ),
  );
  const [quantities, setQuantities] = React.useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        room.quantities.map((row) => [row.key, row.usage?.quantity ?? '']),
      ),
  );
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const quantityOpen = (row: QuantityRow) => open && !row.contract.finalized;
  const typedReading = (row: SheetRow) => readings[row.meterId]?.trim() ?? '';
  const typedQuantity = (row: QuantityRow) => quantities[row.key]?.trim() ?? '';

  const newReadings = metersOpen
    ? room.meters.filter((row) => !row.readingId && typedReading(row))
    : [];
  const changedReadings = metersOpen
    ? room.meters.filter(
        (row) => row.readingId && typedReading(row) !== (row.value ?? ''),
      )
    : [];
  const newQuantities = room.quantities.filter(
    (row) => quantityOpen(row) && !row.usage && typedQuantity(row),
  );
  const changedQuantities = room.quantities.filter(
    (row) =>
      quantityOpen(row) &&
      row.usage &&
      typedQuantity(row) !== row.usage.quantity,
  );
  const corrections = changedReadings.length + changedQuantities.length;
  const changes = newReadings.length + newQuantities.length + corrections;

  /** Whole number, not below the previous reading. The server checks again. */
  const readingProblem = (row: SheetRow) => {
    const value = typedReading(row);
    if (!value) return undefined;
    if (!whole(value)) return t('billing:enterAWholeReading');
    if (row.previousValue !== null && BigInt(value) < BigInt(row.previousValue))
      return t('billing:readingBelowPrevious', {
        value: format.reading(row.previousValue),
      });

    return undefined;
  };

  const consumption = (row: SheetRow) => {
    const value = typedReading(row);
    if (!whole(value) || row.previousValue === null) return null;

    return String(BigInt(value) - BigInt(row.previousValue));
  };

  const save = async (andNext: boolean) => {
    const local: Record<string, string> = {};

    for (const row of [...newReadings, ...changedReadings]) {
      const problem = readingProblem(row);
      if (problem) local[row.meterId] = problem;
    }

    for (const row of [...newQuantities, ...changedQuantities])
      if (!whole(typedQuantity(row)))
        local[row.key] = t('billing:enterAWholeQuantity');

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
            newReadings.map((row) => ({
              meterId: row.meterId,
              readingDate: date,
              value: typedReading(row),
            })),
          );
          for (const rejected of result.rejected)
            failed[rejected.meterId] = rejectionLabel(rejected.reason, t);
        });
      for (const row of changedReadings)
        await attempt(row.meterId, 'Value', () =>
          periodsApi.correct(propertyId, row.readingId!, {
            readingDate: date,
            value: typedReading(row),
            reason,
          }),
        );
      for (const row of newQuantities)
        await attempt(row.key, 'Quantity', () =>
          chargesApi.recordUsage(propertyId, period.id, {
            contractId: row.contract.contractId,
            serviceId: row.line.serviceId,
            quantity: typedQuantity(row),
          }),
        );
      for (const row of changedQuantities)
        await attempt(row.key, 'Quantity', () =>
          chargesApi.correctUsage(propertyId, period.id, row.usage!.id, {
            quantity: typedQuantity(row),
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

  const busy = command.busy;
  const shownKeys = new Set([
    ...room.meters.map((row) => row.meterId),
    ...room.quantities.map((row) => row.key),
    ...(corrections > 0 ? ['reason'] : []),
    ...(metersOpen && room.meters.length ? ['date'] : []),
  ]);

  return (
    <FormDialog
      title={t('billing:roomFiguresTitle', { room: room.roomCode })}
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
          {metersOpen && room.meters.length > 0 && (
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
          {room.meters.length > 0 && (
            <section className="space-y-form" aria-labelledby="room-meters">
              <h3 id="room-meters" className="text-body font-medium">
                {t('billing:meters')}
              </h3>
              {open && !metersOpen && (
                <Alert>
                  <AlertDescription>
                    {t('billing:readingWindowOpensOn', {
                      date: format.date(period.readingWindowStart),
                    })}
                  </AlertDescription>
                </Alert>
              )}
              <ul className="divide-y rounded-card border">
                {room.meters.map((row) => {
                  const unit = readingUnit(row.utility);
                  const problem = errors[row.meterId] ?? readingProblem(row);
                  const used = consumption(row);
                  const errorId = `${row.meterId}-error`;

                  return (
                    <li
                      key={row.meterId}
                      className="grid grid-cols-[minmax(0,1fr)_8rem_6rem] items-center gap-x-form gap-y-1 p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {utilityLabel(row.utility, t)} · {row.meterCode}
                        </p>
                        <p className="text-metadata text-muted-foreground">
                          {row.previousValue === null
                            ? t('billing:noPreviousReading')
                            : t('billing:previousReadingOn', {
                                value: format.reading(row.previousValue),
                                unit,
                                date: row.previousReadingDate
                                  ? format.date(row.previousReadingDate)
                                  : '—',
                              })}
                        </p>
                      </div>
                      {metersOpen ? (
                        <Input
                          aria-label={t('billing:newReadingOf', {
                            utility: utilityLabel(row.utility, t),
                          })}
                          aria-invalid={Boolean(problem) || undefined}
                          aria-describedby={problem ? errorId : undefined}
                          inputMode="numeric"
                          maxLength={18}
                          className="text-right tabular-nums"
                          value={readings[row.meterId] ?? ''}
                          onChange={(event) => {
                            const value = event.target.value;
                            setReadings((current) => ({
                              ...current,
                              [row.meterId]: value,
                            }));
                          }}
                        />
                      ) : (
                        <span className="text-right tabular-nums">
                          {row.value === null ? '—' : format.reading(row.value)}
                        </span>
                      )}
                      <span
                        className={cn(
                          'text-right tabular-nums text-muted-foreground',
                          used?.startsWith('-') && 'text-destructive',
                        )}
                      >
                        {used === null
                          ? '—'
                          : `+${format.reading(used)} ${unit}`}
                      </span>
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
          {room.quantities.length > 0 && (
            <section className="space-y-form" aria-labelledby="room-quantities">
              <h3 id="room-quantities" className="text-body font-medium">
                {t('billing:serviceQuantities')}
              </h3>
              <ul className="divide-y rounded-card border">
                {room.quantities.map((row) => {
                  const name = nameOf(row);
                  const problem = errors[row.key];
                  const errorId = `${row.key}-error`;

                  return (
                    <li
                      key={row.key}
                      className="grid grid-cols-[minmax(0,1fr)_8rem_6rem] items-center gap-x-form gap-y-1 p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{name}</p>
                        <p className="text-metadata text-muted-foreground">
                          {row.line.unitPrice === null
                            ? row.contract.contractCode
                            : `${formatRent(row.line.unitPrice, language)} · ${row.contract.contractCode}`}
                        </p>
                      </div>
                      {quantityOpen(row) ? (
                        <Input
                          aria-label={t('billing:quantityOfService', {
                            service: name,
                            contract: row.contract.contractCode,
                          })}
                          aria-invalid={Boolean(problem) || undefined}
                          aria-describedby={problem ? errorId : undefined}
                          inputMode="numeric"
                          maxLength={18}
                          className="text-right tabular-nums"
                          value={quantities[row.key] ?? ''}
                          onChange={(event) => {
                            const value = event.target.value;
                            setQuantities((current) => ({
                              ...current,
                              [row.key]: value,
                            }));
                          }}
                        />
                      ) : (
                        <span className="text-right tabular-nums">
                          {row.usage ? format.reading(row.usage.quantity) : '—'}
                        </span>
                      )}
                      <span className="text-right text-metadata text-muted-foreground">
                        {row.contract.finalized ? t('billing:final') : ''}
                      </span>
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
          {/* A Meter that stopped meanwhile leaves the reloaded Room, so its reason shows here. */}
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
            {open ? t('common:cancel') : t('common:close')}
          </Button>
          {open && next && (
            <Button
              type="button"
              variant="outline"
              disabled={busy || command.forbidden}
              onClick={() => void save(true)}
            >
              {t('billing:saveAndNextRoom')}
            </Button>
          )}
          {open && (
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
