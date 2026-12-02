import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import {
  meterCreateSchema,
  utilityValues,
  type Utility,
} from '../api/meter-contracts';
import { metersApi } from '../api/meters';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import { readingUnit, utilityLabel } from '../lib/billing-labels';

import { WriteProblem } from './billing-fields';
import {
  BillingControl,
  BillingField,
  BillingForm,
  useBillingForm,
} from './billing-form';
import { RoomSelect } from './room-select';

/** The usual code of a Room's Meter, so most installs need no typing. */
const suggestedCode = (roomCode: string, utility: Utility) =>
  `${roomCode}-${utility === 'water' ? 'N' : 'D'}`;

type CreateValues = {
  roomId: string;
  code: string;
  utility: Utility;
  initialReadingDate: string;
  initialReadingValue: string;
  serial: string;
  note: string;
};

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
  const [roomCode, setRoomCode] = React.useState(room?.code ?? '');
  const form = useBillingForm<CreateValues>({
    schema: meterCreateSchema,
    defaultValues: {
      roomId: room?.id ?? '',
      code: room ? suggestedCode(room.code, 'electricity') : '',
      utility: 'electricity',
      initialReadingDate: businessToday(),
      initialReadingValue: '',
      serial: '',
      note: '',
    },
    error: command.error,
    serverFields: {
      RoomId: 'roomId',
      Code: 'code',
      Utility: 'utility',
      InitialReadingDate: 'initialReadingDate',
      InitialReadingValue: 'initialReadingValue',
      Serial: 'serial',
      Note: 'note',
    },
    duplicate: { path: 'code', message: t('billing:meterCodeOrSerialTaken') },
  });
  const { roomId, utility, code } = form.watch();
  // Whether the submit that follows keeps the dialog open for the next Meter.
  const another = React.useRef(false);
  const [added, setAdded] = React.useState<string[]>([]);
  // The code is suggested, so the next thing to type is the reading.
  const readingInput = React.useRef<HTMLInputElement | null>(null);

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
      form.setValue(
        'code',
        nextRoomCode ? suggestedCode(nextRoomCode, next) : '',
      );
    form.setValue('utility', next);
  };

  const pickRoom = (nextId: string, nextCode = '') => {
    form.setValue('roomId', nextId, {
      shouldValidate: form.formState.isSubmitted,
    });
    if (!code || code === suggestedCode(roomCode, utility))
      form.setValue('code', nextCode ? suggestedCode(nextCode, utility) : '');
    setRoomCode(nextCode);
  };

  const save = async (input: CreateValues) => {
    const outcome = command.locked
      ? await command.resend<{ code: string }>()
      : await command.create(() => metersApi.create(propertyId, input));
    if (!outcome?.result) return;
    if (!another.current) return close();

    setAdded((current) => [...current, outcome.result.code]);
    command.settle();
    const other: Utility = utility === 'electricity' ? 'water' : 'electricity';
    const otherFree = !taken(other);
    form.setValue('serial', '');
    form.setValue('note', '');
    form.setValue('initialReadingValue', '');

    if (otherFree) {
      form.setValue('utility', other);
      form.setValue('code', suggestedCode(roomCode, other));
    } else if (!room) {
      form.setValue('roomId', '');
      setRoomCode('');
      form.setValue('utility', 'electricity');
      form.setValue('code', '');
    }

    readingInput.current?.focus();
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('billing:addMeter')}
      description={t('billing:addMeterHelp')}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <BillingForm form={form} onSubmit={save}>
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
              <BillingControl name="roomId">
                {(_, error) => (
                  <RoomSelect
                    propertyId={propertyId}
                    label={t('billing:room')}
                    value={roomId}
                    error={error}
                    onChange={pickRoom}
                  />
                )}
              </BillingControl>
            )}
            <BillingControl name="utility">
              {(_, error) => (
                <SegmentedControl
                  legend={t('billing:utility')}
                  name="utility"
                  value={utility}
                  onChange={(next) => choose(next)}
                  error={error}
                  options={utilityValues.map((candidate) => ({
                    value: candidate,
                    label: `${utilityLabel(candidate, t)} (${readingUnit(candidate)})`,
                    disabledReason: taken(candidate)
                      ? t('billing:roomAlreadyHasThisMeter')
                      : undefined,
                  }))}
                />
              )}
            </BillingControl>
            <div className="grid gap-form sm:grid-cols-2">
              <BillingField
                name="code"
                label={t('billing:meterCode')}
                hint={t('billing:meterCodeHint')}
              >
                {(field) => <Input maxLength={32} {...field} />}
              </BillingField>
              <BillingField name="serial" label={t('billing:serialOptional')}>
                {(field) => <Input maxLength={64} {...field} />}
              </BillingField>
              <BillingControl name="initialReadingDate">
                {(field, error) => (
                  <DatePicker
                    label={t('billing:installedOn')}
                    name={field.name}
                    value={field.value}
                    max={businessToday()}
                    timeZone="Asia/Ho_Chi_Minh"
                    error={error}
                    onValueChange={field.onChange}
                  />
                )}
              </BillingControl>
              <BillingField
                name="initialReadingValue"
                label={t('billing:initialReadingIn', {
                  unit: readingUnit(utility),
                })}
                hint={t('billing:initialReadingHint')}
              >
                {({ ref, ...field }) => (
                  <Input
                    inputMode="numeric"
                    maxLength={18}
                    {...field}
                    ref={(element) => {
                      ref(element);
                      readingInput.current = element;
                    }}
                  />
                )}
              </BillingField>
            </div>
            <BillingField name="note" label={t('billing:noteOptional')}>
              {(field) => <Textarea maxLength={500} rows={2} {...field} />}
            </BillingField>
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
            icon={buttonIcons.cancel}
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {added.length ? t('common:close') : t('common:cancel')}
          </Button>
          <Button
            icon={buttonIcons.save}
            type="submit"
            variant="outline"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
            onClick={() => (another.current = true)}
          >
            {t('billing:saveAndAddAnother')}
          </Button>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
            onClick={() => (another.current = false)}
          >
            {command.phase === 'uncertain'
              ? t('billing:checkAgain')
              : t('billing:addMeter')}
          </Button>
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};
