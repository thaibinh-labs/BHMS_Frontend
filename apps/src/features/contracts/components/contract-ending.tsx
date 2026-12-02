import * as React from 'react';

import { ImpactNote, type Kept } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  FormDialogBody,
  FormDialogColumns,
  FormDialogFooter,
} from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import {
  contractCancelSchema,
  contractCloseSchema,
  type Contract,
} from '../api/contract-contracts';
import { contractsApi } from '../api/contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  contractStatusLabel,
  contractStatusTone,
  roomStatusLabel,
} from '../lib/contract-labels';

import { ConflictAlert, useDialogError } from './contract-activation';
import {
  checkHandoverReadings,
  HandoverReadingFields,
  type HandoverValues,
} from './handover-readings';

type Common = {
  propertyId: string;
  contract: Contract;
  close: () => void;
  reload: () => void;
};

const Reason = ({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) => {
  const t = useTranslate();

  return (
    <label className="block space-y-1 text-body">
      <span>{t('contracts:reason')}</span>
      <Input
        maxLength={500}
        aria-label={t('contracts:reason')}
        value={value}
        aria-invalid={Boolean(error) || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p role="alert" className="text-metadata text-destructive">
          {error}
        </p>
      )}
    </label>
  );
};

/**
 * Cancels a draft or pending Contract. A deposit that is not voided blocks it, because
 * there is no refund workflow, so the dialog sends the user to the deposit instead.
 */
export const CancelDialog = ({
  propertyId,
  contract,
  close,
  reload,
}: Common) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();
  const { field } = useDialogError(command);
  const standing = contract.deposits.some(
    (deposit) => deposit.status !== 'voided',
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { reason, version: contract.version };
    const parsed = contractCancelSchema.safeParse(input);

    if (!parsed.success) {
      setProblem(formatValidationIssue(parsed.error.issues[0], t));

      return;
    }

    setProblem(undefined);

    const outcome = await command.exec('contract.manage', () =>
      contractsApi.cancel(propertyId, contract.id, input),
    );
    if (outcome?.result) close();
    else if (
      outcome?.error?.kind === 'lifecycle-conflict' ||
      outcome?.error?.kind === 'concurrency-conflict'
    )
      reload();
  };

  return (
    <FormDialog
      title={t('contracts:cancelContract')}
      busy={command.busy}
      size="lg"
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          {standing ? (
            <Alert variant="warning">
              <AlertTitle>{t('contracts:voidTheDepositFirst')}</AlertTitle>
              <AlertDescription>
                <p>
                  {t('contracts:aDepositStandsSoTheContractCannotBeCancelled')}
                </p>
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <FormDialogColumns>
                <div className="space-y-form">
                  <Reason
                    value={reason}
                    error={problem ?? field('Reason')}
                    onChange={(next) => {
                      setReason(next);
                      setProblem(undefined);
                    }}
                  />
                </div>
                <ImpactNote
                  changes={[
                    {
                      subject: t('contracts:subjectContract'),
                      from: {
                        label: contractStatusLabel(contract.status, t),
                        tone: contractStatusTone(contract.status),
                      },
                      to: {
                        label: contractStatusLabel('cancelled', t),
                        tone: 'destructive',
                      },
                    },
                  ]}
                  notices={[t('contracts:effectPlannedStaysCancelled')]}
                />
              </FormDialogColumns>
            </>
          )}
          <ConflictAlert
            command={command}
            title={t('contracts:contractNotCancelled')}
            reload={() => {
              close();
              reload();
            }}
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
            {t('common:cancel')}
          </Button>
          {!standing && (
            <Button
              icon={buttonIcons.remove}
              type="submit"
              variant="destructive"
              isLoading={command.busy}
              disabled={command.busy || command.forbidden}
            >
              {t('contracts:cancelContract')}
            </Button>
          )}
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * Ends an active Contract administratively. The held deposit stays held: there is no
 * refund or deduction here, and an outstanding Debt never blocks it.
 */
export const CloseDialog = ({
  propertyId,
  contract,
  close,
  reload,
}: Common) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [actualEndDate, setActualEndDate] = React.useState(businessToday());
  const [roomTarget, setRoomTarget] = React.useState<'available' | 'inactive'>(
    'available',
  );
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<'actualEndDate' | 'reason', string>>
  >({});
  const [readingValues, setReadingValues] = React.useState<HandoverValues>({});
  const [readingErrors, setReadingErrors] = React.useState<HandoverValues>({});
  const { field } = useDialogError(command);

  // Nobody moved in while the Room still waits, so no stay exists and the Room cannot be taken out.
  const nobodyMovedIn = contract.roomStatus === 'pending_move_in';
  const held = contract.deposits.find((deposit) => deposit.status === 'held');
  const earliest =
    contract.movedInOn && contract.movedInOn > contract.startDate
      ? contract.movedInOn
      : contract.startDate;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Only Occupants who moved in hand the Meters back.
    const checked = checkHandoverReadings(
      nobodyMovedIn ? [] : contract.handoverMeters,
      readingValues,
      t,
    );
    setReadingErrors(checked.errors);
    const input = {
      actualEndDate,
      roomTarget,
      reason,
      version: contract.version,
      readings: checked.readings,
    };
    const parsed = contractCloseSchema.safeParse(input);
    const next: Partial<Record<'actualEndDate' | 'reason', string>> = {};

    if (!parsed.success)
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'actualEndDate' || key === 'reason')
          next[key] ??= formatValidationIssue(issue, t);
      }

    if (actualEndDate < earliest)
      next.actualEndDate ??= t('contracts:endBeforeStartOrMoveIn');
    setErrors(next);
    if (Object.keys(next).length || Object.keys(checked.errors).length) return;

    const outcome = await command.exec('contract.manage', () =>
      contractsApi.close(propertyId, contract.id, input),
    );
    if (outcome?.result) close();
    else if (
      outcome?.error?.kind === 'lifecycle-conflict' ||
      outcome?.error?.kind === 'concurrency-conflict'
    )
      reload();
  };

  return (
    <FormDialog
      title={t('contracts:closeContract')}
      busy={command.busy}
      size="lg"
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <FormDialogColumns>
            <div className="space-y-form">
              <DatePicker
                label={t('contracts:actualEndDate')}
                name="actualEndDate"
                value={actualEndDate}
                max={businessToday()}
                timeZone="Asia/Ho_Chi_Minh"
                error={errors.actualEndDate ?? field('ActualEndDate')}
                onValueChange={setActualEndDate}
              />
              <fieldset className="space-y-2">
                <legend className="text-body font-medium">
                  {t('contracts:roomAfterClosing')}
                </legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <label className="flex items-center gap-2 text-body">
                    <input
                      type="radio"
                      name="room-target"
                      checked={roomTarget === 'available'}
                      onChange={() => setRoomTarget('available')}
                    />
                    {t('contracts:roomAvailable')}
                  </label>
                  <label className="flex items-center gap-2 text-body">
                    <input
                      type="radio"
                      name="room-target"
                      checked={roomTarget === 'inactive'}
                      disabled={nobodyMovedIn}
                      onChange={() => setRoomTarget('inactive')}
                    />
                    {t('contracts:roomInactive')}
                  </label>
                </div>
                {nobodyMovedIn && (
                  <p className="text-metadata text-muted-foreground">
                    {t('contracts:roomWaitingSoItCannotBeTakenOut')}
                  </p>
                )}
                {field('RoomTarget') && (
                  <p role="alert" className="text-metadata text-destructive">
                    {field('RoomTarget')}
                  </p>
                )}
              </fieldset>
              <Reason
                value={reason}
                error={errors.reason ?? field('Reason')}
                onChange={(next) => {
                  setReason(next);
                  setErrors((current) => ({ ...current, reason: undefined }));
                }}
              />
              {!nobodyMovedIn && (
                <HandoverReadingFields
                  meters={contract.handoverMeters}
                  values={readingValues}
                  errors={readingErrors}
                  serverError={field('Readings')}
                  onChange={(meterId, value) =>
                    setReadingValues((current) => ({
                      ...current,
                      [meterId]: value,
                    }))
                  }
                />
              )}
            </div>
            <ImpactNote
              changes={[
                {
                  subject: t('contracts:subjectContract'),
                  from: {
                    label: contractStatusLabel('active', t),
                    tone: 'success' as const,
                  },
                  to: { label: contractStatusLabel('ended', t) },
                },
                {
                  subject: t('contracts:roomValue', { v0: contract.roomCode }),
                  from: { label: roomStatusLabel(contract.roomStatus, t) },
                  to: {
                    label: roomStatusLabel(roomTarget, t),
                    tone: roomTarget === 'available' ? 'success' : 'secondary',
                  },
                },
              ]}
              unchanged={[
                held
                  ? {
                      label: t('contracts:heldDeposit'),
                      value: formatRent(held.amount, language),
                    }
                  : null,
                t('contracts:theDepositIsNotRefundedOrDeducted'),
                t('contracts:noDebtDataInThisRelease'),
              ].filter((item): item is Kept => item !== null)}
              notices={[
                nobodyMovedIn
                  ? t('contracts:noStayWillBeRecorded')
                  : t('contracts:effectStaysEnd'),
              ]}
            />
          </FormDialogColumns>
          <ConflictAlert
            command={command}
            title={t('contracts:contractNotClosed')}
            reload={() => {
              close();
              reload();
            }}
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
            {t('common:cancel')}
          </Button>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:closeContract')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
