import { Pencil } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { StatusBadge, TableActionButton } from '@/components/data-display';
import { FormActionBar } from '@/components/layouts';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { useDirtyForm } from '@/lib/unsaved-changes';
import { cn } from '@/utils/cn';

import { periodsApi } from '../api/billing';
import { utilityValues, type Utility } from '../api/meter-contracts';
import type {
  ReadingSheet as Sheet,
  RejectionReason,
  SheetRow,
} from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  readingUnit,
  rejectionLabel,
  utilityLabel,
} from '../lib/billing-labels';
import { meterDetailHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { CorrectReadingDialog } from './reading-dialogs';

const formId = 'reading-sheet';

/** Room by room, electricity before water, so the order follows a walk through the house. */
const byRoom = (a: SheetRow, b: SheetRow) =>
  a.roomCode.localeCompare(b.roomCode, undefined, { numeric: true }) ||
  utilityValues.indexOf(a.utility) - utilityValues.indexOf(b.utility);

/** Today when it is inside the window; otherwise the window's nearest end. */
const defaultDate = (start: string, end: string, today: string) =>
  today < start ? start : today > end ? end : today;

type Check =
  | { kind: 'local'; message: string }
  | { kind: 'server'; reason: RejectionReason };

/**
 * The periodic readings of one period as a grid: the previous reading read-only, the new one
 * typed, consumption shown as the user types. Every typed row is saved in one request; the
 * server keeps the valid rows and returns each rejected one with its reason.
 */
export const ReadingSheet = ({
  propertyId,
  sheet,
  canWrite,
  initialRoom = '',
}: {
  propertyId: string;
  sheet: Sheet;
  canWrite: boolean;
  /** A Room to show first, such as the one a missing-reading blocker names. */
  initialRoom?: string;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const command = useBillingWriteCommand(propertyId);
  const { period } = sheet;
  const today = businessToday();
  const windowOpen = today >= period.readingWindowStart;
  const editable = canWrite && period.status === 'open' && windowOpen;

  const [date, setDate] = React.useState(
    defaultDate(period.readingWindowStart, period.readingWindowEnd, today),
  );
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [checks, setChecks] = React.useState<Record<string, Check>>({});
  const [utility, setUtility] = React.useState<Utility | ''>('');
  const [missingOnly, setMissingOnly] = React.useState(false);
  const [room, setRoom] = React.useState(initialRoom);
  const [summary, setSummary] = React.useState<{
    saved: number;
    rejected: number;
  }>();
  const [dateError, setDateError] = React.useState<string>();
  const [correcting, setCorrecting] = React.useState<SheetRow>();
  const inputs = React.useRef(new Map<string, HTMLInputElement>());

  const typed = Object.entries(drafts).filter(([, value]) => value.trim());
  useDirtyForm(typed.length > 0, command.busy);

  const rows = [...sheet.rows]
    .sort(byRoom)
    .filter(
      (row) =>
        (!utility || row.utility === utility) &&
        (!missingOnly || (row.required && row.readingId === null)) &&
        (!room.trim() ||
          row.roomCode.toLowerCase().includes(room.trim().toLowerCase())),
    );
  const open = rows.filter((row) => row.readingId === null);

  /** Whole number, not below the previous reading. The server checks again. */
  const localCheck = (row: SheetRow, value: string): string | undefined => {
    if (!/^\d+$/.test(value.trim())) return t('billing:enterAWholeReading');
    if (
      row.previousValue !== null &&
      BigInt(value.trim()) < BigInt(row.previousValue)
    )
      return t('billing:readingBelowPrevious', {
        value: format.reading(row.previousValue),
      });

    return undefined;
  };

  const consumption = (row: SheetRow) => {
    const value = drafts[row.meterId]?.trim();
    if (row.readingId !== null) return row.consumption;
    if (!value || !/^\d+$/.test(value) || row.previousValue === null)
      return null;

    return String(BigInt(value) - BigInt(row.previousValue));
  };

  const move = (meterId: string, step: 1 | -1) => {
    const ids = open.map((row) => row.meterId);
    const next = ids[ids.indexOf(meterId) + step];
    if (next) inputs.current.get(next)?.focus();
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();

    if (date < period.readingWindowStart || date > period.readingWindowEnd) {
      setDateError(
        t('billing:dateOutsideWindow', {
          from: format.date(period.readingWindowStart),
          to: format.date(period.readingWindowEnd),
        }),
      );

      return;
    }

    if (date > today) {
      setDateError(t('billing:dateCannotBeInTheFuture'));

      return;
    }

    setDateError(undefined);

    const local: Record<string, Check> = {};
    const send: { meterId: string; readingDate: string; value: string }[] = [];

    for (const [meterId, value] of typed) {
      const row = sheet.rows.find((candidate) => candidate.meterId === meterId);
      if (!row || row.readingId !== null) continue;
      const problem = localCheck(row, value);
      if (problem) local[meterId] = { kind: 'local', message: problem };
      else send.push({ meterId, readingDate: date, value: value.trim() });
    }

    setChecks(local);
    if (!send.length) return;

    const outcome = await command.exec(() =>
      periodsApi.record(propertyId, period.id, send),
    );
    if (!outcome?.result) return;
    const { recorded, rejected } = outcome.result;
    setChecks({
      ...local,
      ...Object.fromEntries(
        rejected.map((row) => [
          row.meterId,
          { kind: 'server', reason: row.reason } satisfies Check,
        ]),
      ),
    });
    setDrafts((current) => {
      const next = { ...current };
      for (const row of recorded) delete next[row.meterId];

      return next;
    });
    setSummary({ saved: recorded.length, rejected: rejected.length });
  };

  const message = (check: Check | undefined) =>
    check?.kind === 'local'
      ? check.message
      : check
        ? rejectionLabel(check.reason, t)
        : undefined;

  return (
    <>
      <form id={formId} noValidate onSubmit={(event) => void save(event)}>
        <div className="space-y-form">
          <div className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4">
            {editable ? (
              <DatePicker
                label={t('billing:readingDateForAll')}
                name="readingDate"
                value={date}
                max={
                  today < period.readingWindowEnd
                    ? today
                    : period.readingWindowEnd
                }
                timeZone="Asia/Ho_Chi_Minh"
                error={dateError}
                onValueChange={setDate}
              />
            ) : (
              <div />
            )}
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('billing:utility')}
              <Select
                value={utility || SELECT_EMPTY_VALUE}
                onValueChange={(value) =>
                  setUtility(
                    value === SELECT_EMPTY_VALUE ? '' : (value as Utility),
                  )
                }
              >
                <SelectTrigger className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_EMPTY_VALUE}>
                    {t('billing:all')}
                  </SelectItem>
                  {utilityValues.map((value) => (
                    <SelectItem key={value} value={value}>
                      {utilityLabel(value, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('billing:roomCodeFilter')}
              <Input
                className="min-h-11"
                value={room}
                onChange={(event) => setRoom(event.target.value)}
              />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-body sm:mt-7">
              <Checkbox
                checked={missingOnly}
                onCheckedChange={(checked) => setMissingOnly(checked === true)}
              />
              {t('billing:missingOnly')}
            </label>
          </div>

          {!windowOpen && period.status === 'open' && (
            <Alert>
              <AlertDescription>
                {t('billing:readingWindowOpensOn', {
                  date: format.date(period.readingWindowStart),
                })}
              </AlertDescription>
            </Alert>
          )}
          {summary && (
            <p
              role="status"
              className={cn(
                'text-body',
                summary.rejected ? 'text-warning' : 'text-success',
              )}
            >
              {summary.rejected
                ? t('billing:readingsSavedWithErrors', {
                    saved: summary.saved,
                    rejected: summary.rejected,
                  })
                : t('billing:readingsSaved', { saved: summary.saved })}
            </p>
          )}
          {command.error && command.error.kind !== 'validation' && (
            <Alert variant="warning">
              <AlertDescription>
                {command.error.detail ?? command.error.title}
              </AlertDescription>
            </Alert>
          )}

          <div
            className="overflow-x-auto rounded-card border"
            role="region"
            aria-label={t('billing:readingSheet')}
          >
            <table className="w-full min-w-[44rem] text-body">
              <caption className="sr-only">{t('billing:readingSheet')}</caption>
              <thead className="bg-muted text-left text-metadata uppercase text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    {t('billing:room')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('billing:meterCode')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('billing:previousReading')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('billing:newReading')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('billing:consumption')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('common:status')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const unit = readingUnit(row.utility);
                  const used = consumption(row);
                  const draft = drafts[row.meterId]?.trim();
                  // A value below the previous reading is flagged as it is typed, not only on save.
                  const problem =
                    message(checks[row.meterId]) ??
                    (draft && /^\d+$/.test(draft) && row.readingId === null
                      ? localCheck(row, draft)
                      : undefined);
                  const errorId = `${row.meterId}-error`;

                  return (
                    <tr key={row.meterId} className="border-t align-top">
                      <td className="px-3 py-2 font-medium">{row.roomCode}</td>
                      <td className="px-3 py-2">
                        <Link
                          className="text-primary underline-offset-4 hover:underline"
                          to={meterDetailHref(propertyId, row.meterId)}
                        >
                          {row.meterCode}
                        </Link>
                        <p className="text-metadata text-muted-foreground">
                          {utilityLabel(row.utility, t)}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {row.previousValue === null ? (
                          '—'
                        ) : (
                          <>
                            {format.reading(row.previousValue)} {unit}
                            {row.previousReadingDate && (
                              <p className="text-metadata text-muted-foreground">
                                {format.date(row.previousReadingDate)}
                              </p>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {row.readingId !== null && row.value !== null ? (
                          <div className="flex items-center gap-1">
                            <span className="tabular-nums">
                              {format.reading(row.value)} {unit}
                            </span>
                            {editable && (
                              <TableActionButton
                                icon={Pencil}
                                label={t('billing:correctReadingOf', {
                                  meter: row.meterCode,
                                })}
                                tooltip={t('billing:correctReading')}
                                onClick={() => setCorrecting(row)}
                              />
                            )}
                          </div>
                        ) : editable ? (
                          <div className="min-w-32 space-y-1">
                            <Input
                              ref={(element) => {
                                if (element)
                                  inputs.current.set(row.meterId, element);
                                else inputs.current.delete(row.meterId);
                              }}
                              aria-label={t('billing:newReadingFor', {
                                room: row.roomCode,
                                utility: utilityLabel(row.utility, t),
                              })}
                              aria-invalid={Boolean(problem) || undefined}
                              aria-describedby={problem ? errorId : undefined}
                              inputMode="numeric"
                              maxLength={18}
                              className="text-right tabular-nums"
                              value={drafts[row.meterId] ?? ''}
                              onChange={(event) => {
                                const value = event.target.value;
                                setDrafts((current) => ({
                                  ...current,
                                  [row.meterId]: value,
                                }));
                                setChecks((current) => {
                                  const next = { ...current };
                                  delete next[row.meterId];

                                  return next;
                                });
                              }}
                              onKeyDown={(event) => {
                                if (
                                  event.key === 'Enter' ||
                                  event.key === 'ArrowDown'
                                ) {
                                  event.preventDefault();
                                  move(row.meterId, 1);
                                } else if (event.key === 'ArrowUp') {
                                  event.preventDefault();
                                  move(row.meterId, -1);
                                }
                              }}
                            />
                            {problem && (
                              <p
                                id={errorId}
                                className="text-metadata text-destructive"
                              >
                                {problem}
                              </p>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td
                        className={cn(
                          'px-3 py-2 text-right tabular-nums',
                          used?.startsWith('-') && 'text-destructive',
                        )}
                      >
                        {used === null
                          ? '—'
                          : `${format.reading(used)} ${unit}`}
                      </td>
                      <td className="px-3 py-2">
                        {row.readingId !== null ? (
                          <StatusBadge
                            label={t('billing:recorded')}
                            tone="success"
                          />
                        ) : row.required ? (
                          <StatusBadge
                            label={t('billing:missing')}
                            tone="warning"
                          />
                        ) : (
                          <StatusBadge label={t('billing:notRequired')} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className="p-4 text-body text-muted-foreground">
                {sheet.rows.length
                  ? t('billing:noRowsMatch')
                  : t('billing:noMetersToRead')}
              </p>
            )}
          </div>
        </div>
        {editable && (
          <FormActionBar
            form={formId}
            placement="sticky"
            leading={
              <span className="text-body text-muted-foreground">
                {t('billing:readingsTyped', { count: typed.length })}
              </span>
            }
            submitLabel={t('billing:saveReadings')}
            cancelLabel={t('billing:discardReadings')}
            onCancel={() => {
              setDrafts({});
              setChecks({});
            }}
            pending={command.busy}
            unchanged={typed.length === 0}
          />
        )}
      </form>
      {/* Outside the form: a portal still bubbles React events to its tree parent. */}
      {correcting && (
        <CorrectReadingDialog
          propertyId={propertyId}
          period={period}
          row={correcting}
          close={() => setCorrecting(undefined)}
        />
      )}
    </>
  );
};
