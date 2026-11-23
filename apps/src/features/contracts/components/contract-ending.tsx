import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { DialogFooter } from '@/components/ui/dialog';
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

import { ConsequencePanel } from './consequence-panel';
import { ConflictAlert, useDialogError } from './contract-activation';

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
  onOpenTab,
}: Common & { onOpenTab: (tab: string) => void }) => {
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
      description={t('contracts:cancelContractHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        {standing ? (
          <Alert variant="warning">
            <AlertTitle>{t('contracts:voidTheDepositFirst')}</AlertTitle>
            <AlertDescription>
              <p>
                {t('contracts:aDepositStandsSoTheContractCannotBeCancelled')}
              </p>
              <Button
                type="button"
                className="mt-2"
                variant="outline"
                onClick={() => {
                  close();
                  onOpenTab('tien-coc');
                }}
              >
                {t('contracts:openTheDepositTab')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <Reason
              value={reason}
              error={problem ?? field('Reason')}
              onChange={(next) => {
                setReason(next);
                setProblem(undefined);
              }}
            />
            <ConsequencePanel
              items={[
                {
                  kind: 'change',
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
                { kind: 'note', text: t('contracts:effectRoomUnchanged') },
                {
                  kind: 'note',
                  text: t('contracts:effectPlannedStaysCancelled'),
                },
              ]}
            />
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
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          {!standing && (
            <Button
              type="submit"
              variant="destructive"
              isLoading={command.busy}
              disabled={command.busy || command.forbidden}
            >
              {t('contracts:cancelContract')}
            </Button>
          )}
        </DialogFooter>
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
    const input = {
      actualEndDate,
      roomTarget,
      reason,
      version: contract.version,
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
    if (Object.keys(next).length) return;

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
      description={t('contracts:closeContractHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        <DatePicker
          label={t('contracts:actualEndDate')}
          name="actualEndDate"
          value={actualEndDate}
          max={businessToday()}
          timeZone="Asia/Ho_Chi_Minh"
          error={errors.actualEndDate ?? field('ActualEndDate')}
          onValueChange={setActualEndDate}
        />
        <p className="-mt-2 text-metadata text-muted-foreground">
          {t('contracts:actualEndDateHelp')}
        </p>
        <fieldset className="space-y-2">
          <legend className="text-body font-medium">
            {t('contracts:roomAfterClosing')}
          </legend>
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
        <ConsequencePanel
          items={[
            {
              kind: 'change',
              subject: t('contracts:subjectContract'),
              from: {
                label: contractStatusLabel('active', t),
                tone: 'success',
              },
              to: { label: contractStatusLabel('ended', t) },
            },
            {
              kind: 'change',
              subject: t('contracts:roomValue', { v0: contract.roomCode }),
              from: { label: roomStatusLabel(contract.roomStatus, t) },
              to: {
                label: roomStatusLabel(roomTarget, t),
                tone: roomTarget === 'available' ? 'success' : 'secondary',
              },
            },
            ...(nobodyMovedIn
              ? []
              : [
                  {
                    kind: 'note' as const,
                    text: t('contracts:effectStaysEnd'),
                  },
                ]),
          ]}
        />
        <div className="rounded-md border bg-muted p-3 text-body">
          <p className="font-medium">{t('contracts:whatStays')}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {held && (
              <li>
                {t('contracts:heldDepositValue', {
                  v0: formatRent(held.amount, language),
                })}
              </li>
            )}
            <li>{t('contracts:theDepositIsNotRefundedOrDeducted')}</li>
            <li>{t('contracts:noDebtDataInThisRelease')}</li>
            {nobodyMovedIn && <li>{t('contracts:noStayWillBeRecorded')}</li>}
          </ul>
        </div>
        <ConflictAlert
          command={command}
          title={t('contracts:contractNotClosed')}
          reload={() => {
            close();
            reload();
          }}
        />
        <DialogFooter>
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
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:closeContract')}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};
