import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { metersApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  meterCreateSchema,
  utilityValues,
  type Utility,
} from '../api/meter-contracts';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import { readingUnit, utilityLabel } from '../lib/billing-labels';

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  serverError,
  pascal,
} from './billing-fields';
import { RoomSelect } from './room-select';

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
        ...fieldIssues<CreateField>(parsed.error, t),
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
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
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
          </fieldset>
          <WriteProblem
            title={t('billing:meterNotAdded')}
            uncertain={command.phase === 'uncertain'}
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
