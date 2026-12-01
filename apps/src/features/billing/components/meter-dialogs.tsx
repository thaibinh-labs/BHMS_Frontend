import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { useSession } from '@/lib/session/session-provider';

import { metersApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  meterCreateSchema,
  meterReplaceSchema,
  meterStatusSchema,
  meterUpdateSchema,
  utilityValues,
  type Meter,
  type Utility,
} from '../api/meter-contracts';
import {
  useBillingCreateCommand,
  useBillingWriteCommand,
} from '../hooks/use-billing-command';
import {
  meterStatusLabel,
  meterStatusTone,
  readingUnit,
  utilityLabel,
} from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import { Labelled, WriteProblem } from './billing-fields';
import { RoomSelect } from './room-select';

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

/** A server field error by its PascalCase name. */
const serverError = (
  error: { fieldErrors: Record<string, string[]> } | undefined,
  name: string,
) => error?.fieldErrors[name]?.[0];

const pascal = (field: string) =>
  field.replace(/^./, (first) => first.toUpperCase());

/** The usual code of a Room's Meter, so most installs need no typing. */
const suggestedCode = (roomCode: string, utility: Utility) =>
  `${roomCode}-${utility === 'water' ? 'N' : 'D'}`;

type CreateField =
  | 'roomId'
  | 'code'
  | 'utility'
  | 'initialReadingDate'
  | 'initialReadingValue'
  | 'serial'
  | 'note';

/**
 * Installs a Meter with its first reading. "Save and add another" keeps the dialog open,
 * moving to the Room's other utility when it has none yet, so a whole house is set up in
 * one sitting.
 */
export const CreateMeterDialog = ({
  propertyId,
  room,
  close,
}: {
  propertyId: string;
  /** A Room chosen beforehand, such as from the Room detail. */
  room?: { id: string; code: string };
  close: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const command = useBillingCreateCommand(propertyId);
  const [roomId, setRoomId] = React.useState(room?.id ?? '');
  const [roomCode, setRoomCode] = React.useState(room?.code ?? '');
  const [utility, setUtility] = React.useState<Utility>('electricity');
  const [code, setCode] = React.useState(
    room ? suggestedCode(room.code, 'electricity') : '',
  );
  const [serial, setSerial] = React.useState('');
  const [note, setNote] = React.useState('');
  const [date, setDate] = React.useState(businessToday());
  const [value, setValue] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<CreateField, string>>
  >({});
  const [added, setAdded] = React.useState<string[]>([]);
  // The code is suggested, so the next thing to type is the reading.
  const readingInput = React.useRef<HTMLInputElement>(null);

  // The Room's active Meters, so a utility it already has is not offered.
  const installed = useQuery({
    queryKey: billingKeys.meterSearch(actor, propertyId, {
      criteria: `room:${roomId}|active`,
      page: 1,
    }),
    queryFn: ({ signal }) =>
      metersApi.search(
        propertyId,
        { roomId, status: 'active', page: 1, pageSize: 10 },
        signal,
      ),
    enabled: Boolean(roomId),
  });
  const taken = (candidate: Utility) =>
    installed.data?.items.some((meter) => meter.utility === candidate) ?? false;

  const choose = (next: Utility, nextRoomCode = roomCode) => {
    // Follow the suggestion only while the user has not typed a code of their own.
    if (!code || code === suggestedCode(roomCode, utility))
      setCode(nextRoomCode ? suggestedCode(nextRoomCode, next) : '');
    setUtility(next);
  };

  const pickRoom = (nextId: string, nextCode = '') => {
    setRoomId(nextId);
    if (!code || code === suggestedCode(roomCode, utility))
      setCode(nextCode ? suggestedCode(nextCode, utility) : '');
    setRoomCode(nextCode);
  };

  const save = async (another: boolean) => {
    const input = {
      roomId,
      code,
      utility,
      initialReadingDate: date,
      initialReadingValue: value,
      serial,
      note,
    };
    const parsed = meterCreateSchema.safeParse(input);

    if (!parsed.success) {
      setErrors({
        ...issues<CreateField>(parsed.error, t),
        // An empty choice is a missing Room, not a malformed id.
        ...(roomId ? {} : { roomId: t('billing:chooseARoom') }),
      });

      return;
    }

    setErrors({});
    const outcome = command.locked
      ? await command.resend<{ code: string }>()
      : await command.create(() => metersApi.create(propertyId, input));
    if (!outcome?.result) return;
    if (!another) return close();

    setAdded((current) => [...current, outcome.result.code]);
    command.settle();
    const other: Utility = utility === 'electricity' ? 'water' : 'electricity';
    const otherFree = !taken(other);
    setSerial('');
    setNote('');
    setValue('');

    if (otherFree) {
      setUtility(other);
      setCode(suggestedCode(roomCode, other));
    } else if (!room) {
      setRoomId('');
      setRoomCode('');
      setUtility('electricity');
      setCode('');
    }

    readingInput.current?.focus();
  };

  const error = command.error;
  const field = (name: CreateField) =>
    errors[name] ?? serverError(error, pascal(name));

  return (
    <FormDialog
      title={t('billing:addMeter')}
      description={t('billing:addMeterHelp')}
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
          {added.length > 0 && (
            <p role="status" className="text-metadata text-success">
              {t('billing:metersAddedSoFar', { codes: added.join(', ') })}
            </p>
          )}
          {room ? (
            <p className="text-body">
              {t('billing:roomIs', { room: room.code })}
            </p>
          ) : (
            <RoomSelect
              propertyId={propertyId}
              label={t('billing:room')}
              value={roomId}
              error={field('roomId')}
              onChange={pickRoom}
            />
          )}
          <SegmentedControl
            legend={t('billing:utility')}
            name="utility"
            value={utility}
            onChange={(next) => choose(next)}
            error={field('utility')}
            options={utilityValues.map((candidate) => ({
              value: candidate,
              label: `${utilityLabel(candidate, t)} (${readingUnit(candidate)})`,
              disabledReason: taken(candidate)
                ? t('billing:roomAlreadyHasThisMeter')
                : undefined,
            }))}
          />
          <div className="grid gap-form sm:grid-cols-2">
            <Labelled
              label={t('billing:meterCode')}
              hint={t('billing:meterCodeHint')}
              error={
                field('code') ??
                (error?.kind === 'duplicate-conflict'
                  ? t('billing:meterCodeOrSerialTaken')
                  : undefined)
              }
            >
              <Input
                maxLength={32}
                value={code}
                aria-invalid={Boolean(field('code')) || undefined}
                onChange={(event) => setCode(event.target.value)}
              />
            </Labelled>
            <Labelled
              label={t('billing:serialOptional')}
              error={field('serial')}
            >
              <Input
                maxLength={64}
                value={serial}
                onChange={(event) => setSerial(event.target.value)}
              />
            </Labelled>
            <DatePicker
              label={t('billing:installedOn')}
              name="initialReadingDate"
              value={date}
              max={businessToday()}
              timeZone="Asia/Ho_Chi_Minh"
              error={field('initialReadingDate')}
              onValueChange={setDate}
            />
            <Labelled
              label={t('billing:initialReadingIn', {
                unit: readingUnit(utility),
              })}
              hint={t('billing:initialReadingHint')}
              error={field('initialReadingValue')}
            >
              <Input
                ref={readingInput}
                inputMode="numeric"
                maxLength={18}
                value={value}
                aria-invalid={
                  Boolean(field('initialReadingValue')) || undefined
                }
                onChange={(event) => setValue(event.target.value)}
              />
            </Labelled>
          </div>
          <Labelled label={t('billing:noteOptional')} error={field('note')}>
            <Textarea
              maxLength={500}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Labelled>
          {command.phase === 'uncertain' && (
            <p role="status" className="text-metadata text-warning">
              {t('billing:meterOutcomeUnknown')}
            </p>
          )}
          <WriteProblem
            title={t('billing:meterNotAdded')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={[
              'RoomId',
              'Code',
              'Utility',
              'InitialReadingDate',
              'InitialReadingValue',
              'Serial',
              'Note',
            ]}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {added.length ? t('common:close') : t('common:cancel')}
          </Button>
          <Button
            type="button"
            variant="outline"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
            onClick={() => void save(true)}
          >
            {t('billing:saveAndAddAnother')}
          </Button>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {command.phase === 'uncertain'
              ? t('billing:checkAgain')
              : t('billing:addMeter')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** Code, serial and note; the Room and utility never change. */
export const EditMeterDialog = ({
  propertyId,
  meter,
  close,
}: {
  propertyId: string;
  meter: Meter;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const [code, setCode] = React.useState(meter.code);
  const [serial, setSerial] = React.useState(meter.serial ?? '');
  const [note, setNote] = React.useState(meter.note ?? '');
  const [errors, setErrors] = React.useState<
    Partial<Record<'code' | 'serial' | 'note', string>>
  >({});
  const unchanged =
    code.trim() === meter.code &&
    serial.trim() === (meter.serial ?? '') &&
    note.trim() === (meter.note ?? '');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { code, serial, note, version: meter.version };
    const parsed = meterUpdateSchema.safeParse(input);

    if (!parsed.success) {
      setErrors(issues(parsed.error, t));

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      metersApi.update(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('billing:editMeter')}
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
            label={t('billing:meterCode')}
            error={
              errors.code ??
              serverError(error, 'Code') ??
              (error?.kind === 'duplicate-conflict'
                ? t('billing:meterCodeOrSerialTaken')
                : undefined)
            }
          >
            <Input
              maxLength={32}
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </Labelled>
          <Labelled
            label={t('billing:serialOptional')}
            error={errors.serial ?? serverError(error, 'Serial')}
          >
            <Input
              maxLength={64}
              value={serial}
              onChange={(event) => setSerial(event.target.value)}
            />
          </Labelled>
          <Labelled
            label={t('billing:noteOptional')}
            error={errors.note ?? serverError(error, 'Note')}
          >
            <Textarea
              maxLength={500}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={['Code', 'Serial', 'Note']}
          />
        </FormDialogBody>
        <FormDialogFooter>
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || unchanged}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

type ReplaceField =
  | 'code'
  | 'replacementDate'
  | 'finalReadingValue'
  | 'initialReadingValue'
  | 'reason'
  | 'serial'
  | 'note';

/**
 * Replaces a broken Meter. The old Meter's last reading and the new Meter's first one sit
 * side by side, so the two indexes are never joined into one.
 */
export const ReplaceMeterDialog = ({
  propertyId,
  meter,
  latest,
  close,
  replaced,
}: {
  propertyId: string;
  meter: Meter;
  /** The old Meter's latest official reading, the floor of its final one. */
  latest?: { value: string; readingDate: string };
  close: () => void;
  replaced: (newMeterId: string) => void;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const command = useBillingWriteCommand(propertyId);
  const unit = readingUnit(meter.utility);
  const [date, setDate] = React.useState(businessToday());
  const [finalValue, setFinalValue] = React.useState('');
  const [code, setCode] = React.useState('');
  const [serial, setSerial] = React.useState('');
  const [initialValue, setInitialValue] = React.useState('0');
  const [note, setNote] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<ReplaceField, string>>
  >({});

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      code,
      replacementDate: date,
      finalReadingValue: finalValue,
      initialReadingValue: initialValue,
      reason,
      version: meter.version,
      serial,
      note,
    };
    const parsed = meterReplaceSchema.safeParse(input);
    const below =
      parsed.success &&
      latest &&
      BigInt(parsed.data.finalReadingValue) < BigInt(latest.value);

    if (!parsed.success || below) {
      setErrors({
        ...(parsed.success ? {} : issues<ReplaceField>(parsed.error, t)),
        ...(below
          ? {
              finalReadingValue: t('billing:readingBelowLatest', {
                value: format.reading(latest.value),
              }),
            }
          : {}),
      });

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      metersApi.replace(propertyId, meter.id, input),
    );
    if (outcome?.result) replaced(outcome.result.id);
  };

  const error = command.error;
  const field = (name: ReplaceField) =>
    errors[name] ?? serverError(error, pascal(name));

  return (
    <FormDialog
      title={t('billing:replaceMeter')}
      description={t('billing:replaceMeterHelp', { code: meter.code })}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <DatePicker
            label={t('billing:replacedOn')}
            name="replacementDate"
            value={date}
            max={businessToday()}
            timeZone="Asia/Ho_Chi_Minh"
            error={field('replacementDate')}
            onValueChange={setDate}
          />
          <div className="grid gap-form sm:grid-cols-2">
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:oldMeter', { code: meter.code })}
              </legend>
              <Labelled
                label={t('billing:finalReadingIn', { unit })}
                hint={
                  latest
                    ? t('billing:latestReadingWas', {
                        value: format.reading(latest.value),
                        unit,
                      })
                    : undefined
                }
                error={field('finalReadingValue')}
              >
                <Input
                  inputMode="numeric"
                  maxLength={18}
                  value={finalValue}
                  onChange={(event) => setFinalValue(event.target.value)}
                />
              </Labelled>
            </fieldset>
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:newMeter')}
              </legend>
              <Labelled
                label={t('billing:meterCode')}
                error={
                  field('code') ??
                  (error?.kind === 'duplicate-conflict'
                    ? t('billing:meterCodeOrSerialTaken')
                    : undefined)
                }
              >
                <Input
                  maxLength={32}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </Labelled>
              <Labelled
                label={t('billing:serialOptional')}
                error={field('serial')}
              >
                <Input
                  maxLength={64}
                  value={serial}
                  onChange={(event) => setSerial(event.target.value)}
                />
              </Labelled>
              <Labelled
                label={t('billing:initialReadingIn', { unit })}
                error={field('initialReadingValue')}
              >
                <Input
                  inputMode="numeric"
                  maxLength={18}
                  value={initialValue}
                  onChange={(event) => setInitialValue(event.target.value)}
                />
              </Labelled>
            </fieldset>
          </div>
          <Labelled label={t('billing:noteOfNewMeter')} error={field('note')}>
            <Textarea
              maxLength={500}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Labelled>
          <Labelled label={t('billing:reason')} error={field('reason')}>
            <Input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <ImpactNote
            changes={[
              {
                subject: meter.code,
                from: {
                  label: meterStatusLabel('active', t),
                  tone: meterStatusTone('active'),
                },
                to: { label: meterStatusLabel('replaced', t) },
              },
            ]}
            notices={[t('billing:replaceEffect')]}
          />
          <WriteProblem
            title={t('billing:meterNotReplaced')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={[
              'Code',
              'ReplacementDate',
              'FinalReadingValue',
              'InitialReadingValue',
              'Reason',
              'Serial',
              'Note',
            ]}
          />
        </FormDialogBody>
        <FormDialogFooter>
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:replaceMeter')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** Stops an active Meter or puts an inactive one back to use, with a reason. */
export const MeterStatusDialog = ({
  propertyId,
  meter,
  close,
}: {
  propertyId: string;
  meter: Meter;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const activate = meter.status === 'inactive';
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { isActive: activate, reason, version: meter.version };
    const parsed = meterStatusSchema.safeParse(input);

    if (!parsed.success) {
      setProblem(issues<'reason'>(parsed.error, t).reason);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      metersApi.setStatus(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const title = activate ? t('billing:resumeMeter') : t('billing:stopMeter');

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:reason')}
            error={problem ?? serverError(command.error, 'Reason')}
          >
            <Input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <ImpactNote
            changes={[
              {
                subject: meter.code,
                from: {
                  label: meterStatusLabel(meter.status, t),
                  tone: meterStatusTone(meter.status),
                },
                to: {
                  label: meterStatusLabel(activate ? 'active' : 'inactive', t),
                  tone: meterStatusTone(activate ? 'active' : 'inactive'),
                },
              },
            ]}
            notices={[
              activate
                ? t('billing:resumeMeterEffect')
                : t('billing:stopMeterEffect'),
            ]}
          />
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <FormDialogFooter>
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
            variant={activate ? 'default' : 'destructive'}
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {title}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
