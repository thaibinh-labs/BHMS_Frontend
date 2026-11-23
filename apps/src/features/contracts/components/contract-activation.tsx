import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { DialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import {
  contractActivateSchema,
  contractMoveInSchema,
  type Contract,
} from '../api/contract-contracts';
import { contractsApi } from '../api/contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  contractStatusLabel,
  depositStatusLabel,
  roomStatusLabel,
} from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

import { ConsequencePanel } from './consequence-panel';

type Field = 'signedOn' | 'moveInDate';

const messageFor = (
  issues: readonly { path: PropertyKey[]; message?: string }[],
  t: ReturnType<typeof useTranslate>,
) => {
  const next: Partial<Record<Field, string>> = {};

  for (const issue of issues) {
    const field = issue.path[0] as Field;
    next[field] ??= formatValidationIssue(issue as never, t);
  }

  return next;
};

export const useDialogError = (
  command: ReturnType<typeof useContractWriteCommand>,
) => {
  const error = command.error;
  const field = (name: string) => error?.fieldErrors[name]?.[0];

  return { error, field };
};

export const ConflictAlert = ({
  command,
  title,
  reload,
}: {
  command: ReturnType<typeof useContractWriteCommand>;
  title: string;
  reload: () => void;
}) => {
  const t = useTranslate();
  const { error } = useDialogError(command);
  if (!error || error.kind === 'validation') return null;

  return (
    <Alert variant="warning">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>
          {error.kind === 'concurrency-conflict'
            ? t('contracts:contractChangedDescription')
            : error.detail ?? error.title}
        </p>
        {(error.kind === 'concurrency-conflict' ||
          error.kind === 'lifecycle-conflict') && (
          <Button
            type="button"
            className="mt-2"
            variant="outline"
            onClick={reload}
          >
            {t('contracts:reload')}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
};

/**
 * Signs and activates in one act: the Contract, its deposit, the stays and the Room
 * change together or not at all. Nothing is shown as changed until the server answers.
 */
export const ActivateDialog = ({
  propertyId,
  contract,
  close,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [signedOn, setSignedOn] = React.useState(businessToday());
  const [movedIn, setMovedIn] = React.useState(false);
  const [moveInDate, setMoveInDate] = React.useState(businessToday());
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>(
    {},
  );
  const { field } = useDialogError(command);
  const format = useContractFormat();
  const collected = contract.deposits.some(
    (deposit) => deposit.status === 'collected',
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      signedOn,
      moveInDate: movedIn ? moveInDate : '',
      version: contract.version,
    };
    const parsed = contractActivateSchema.safeParse(input);
    const next = parsed.success ? {} : messageFor(parsed.error.issues, t);
    const early = t('contracts:dateBeforeContractStart');
    if (signedOn < contract.startDate) next.signedOn ??= early;
    if (movedIn && moveInDate < contract.startDate) next.moveInDate ??= early;
    setErrors(next);
    if (Object.keys(next).length) return;

    const outcome = await command.exec('contract.manage', () =>
      contractsApi.activate(propertyId, contract.id, input),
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
      title={t('contracts:signAndActivate')}
      description={t('contracts:signAndActivateHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        <DatePicker
          label={t('contracts:signedOn')}
          name="signedOn"
          value={signedOn}
          max={businessToday()}
          timeZone="Asia/Ho_Chi_Minh"
          error={errors.signedOn ?? field('SignedOn')}
          onValueChange={setSignedOn}
        />
        <fieldset className="space-y-2">
          <legend className="text-body font-medium">
            {t('contracts:haveTheOccupantsMovedIn')}
          </legend>
          <label className="flex items-center gap-2 text-body">
            <input
              type="radio"
              name="moved-in"
              checked={!movedIn}
              onChange={() => setMovedIn(false)}
            />
            {t('contracts:notYet')}
          </label>
          <label className="flex items-center gap-2 text-body">
            <input
              type="radio"
              name="moved-in"
              checked={movedIn}
              onChange={() => setMovedIn(true)}
            />
            {t('contracts:alreadyMovedIn')}
          </label>
        </fieldset>
        {movedIn && (
          <DatePicker
            label={t('contracts:movedInOn')}
            name="moveInDate"
            value={moveInDate}
            max={businessToday()}
            timeZone="Asia/Ho_Chi_Minh"
            error={errors.moveInDate ?? field('MoveInDate')}
            onValueChange={setMoveInDate}
          />
        )}
        <ConsequencePanel
          items={[
            {
              kind: 'change',
              subject: t('contracts:subjectContract'),
              from: {
                label: contractStatusLabel('pending_signature', t),
                tone: 'information',
              },
              to: { label: contractStatusLabel('active', t), tone: 'success' },
              note: t('contracts:effectContractCannotBeCancelled'),
            },
            ...(collected
              ? [
                  {
                    kind: 'change' as const,
                    subject: t('contracts:subjectDeposit'),
                    from: {
                      label: depositStatusLabel('collected', t),
                      tone: 'information' as const,
                    },
                    to: {
                      label: depositStatusLabel('held', t),
                      tone: 'success' as const,
                    },
                  },
                ]
              : []),
            {
              kind: 'change',
              subject: t('contracts:roomValue', { v0: contract.roomCode }),
              from: { label: roomStatusLabel(contract.roomStatus, t) },
              to: {
                label: movedIn
                  ? roomStatusLabel('occupied', t)
                  : roomStatusLabel('pending_move_in', t),
                tone: 'information',
              },
            },
            {
              kind: 'note',
              text: movedIn
                ? t('contracts:effectStaysBegin', {
                    v0: format.date(moveInDate),
                  })
                : t('contracts:effectEveryoneMovesInTogether'),
            },
          ]}
        />
        <ConflictAlert
          command={command}
          title={t('contracts:contractNotActivated')}
          reload={() => {
            close();
            reload();
          }}
        />
        {command.error?.kind === 'validation' &&
          !command.error.fieldErrors.SignedOn &&
          !command.error.fieldErrors.MoveInDate && (
            <Alert variant="destructive">
              <AlertTitle>{t('contracts:contractNotActivated')}</AlertTitle>
              <AlertDescription>
                <p>
                  {Object.values(command.error.fieldErrors).flat()[0] ??
                    command.error.title}
                </p>
              </AlertDescription>
            </Alert>
          )}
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:signAndActivate')}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};

/** Confirms the arrival of everyone at once, for a Contract activated without it. */
export const MoveInDialog = ({
  propertyId,
  contract,
  close,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [moveInDate, setMoveInDate] = React.useState(businessToday());
  const [problem, setProblem] = React.useState<string>();
  const { field } = useDialogError(command);
  const format = useContractFormat();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { moveInDate, version: contract.version };
    const parsed = contractMoveInSchema.safeParse(input);
    const next = parsed.success
      ? undefined
      : messageFor(parsed.error.issues, t).moveInDate;
    const message =
      next ??
      (moveInDate < contract.startDate
        ? t('contracts:dateBeforeContractStart')
        : undefined);
    setProblem(message);
    if (message) return;

    const outcome = await command.exec('contract.manage', () =>
      contractsApi.moveIn(propertyId, contract.id, input),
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
      title={t('contracts:confirmMoveIn')}
      description={t('contracts:confirmMoveInHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        <DatePicker
          label={t('contracts:movedInOn')}
          name="moveInDate"
          value={moveInDate}
          max={businessToday()}
          timeZone="Asia/Ho_Chi_Minh"
          error={problem ?? field('MoveInDate')}
          onValueChange={(value) => {
            setMoveInDate(value);
            setProblem(undefined);
          }}
        />
        <p className="text-body text-muted-foreground">
          {t('contracts:everyonePlannedMovesInOnTheSameDay')}
        </p>
        <ConsequencePanel
          items={[
            {
              kind: 'change',
              subject: t('contracts:roomValue', { v0: contract.roomCode }),
              from: { label: roomStatusLabel('pending_move_in', t) },
              to: {
                label: roomStatusLabel('occupied', t),
                tone: 'information',
              },
            },
            {
              kind: 'note',
              text: t('contracts:effectStaysBegin', {
                v0: format.date(moveInDate),
              }),
            },
          ]}
        />
        <ConflictAlert
          command={command}
          title={t('contracts:moveInNotConfirmed')}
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:confirmMoveIn')}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * Settles the draft for printing and signing. It locks the Room, the people and the terms
 * until the Contract is reopened, so the dialog says so before it asks.
 */
export const SubmitDialog = ({
  propertyId,
  contract,
  close,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.run({
      kind: 'submit',
      version: contract.version,
    });
    if (outcome?.updated) close();
    else if (
      outcome?.error?.kind === 'lifecycle-conflict' ||
      outcome?.error?.kind === 'concurrency-conflict'
    )
      reload();
  };

  return (
    <FormDialog
      title={t('contracts:submitForSignature')}
      description={t('contracts:submitForSignatureHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        <ConsequencePanel
          items={[
            {
              kind: 'change',
              subject: t('contracts:subjectContract'),
              from: { label: contractStatusLabel('draft', t) },
              to: {
                label: contractStatusLabel('pending_signature', t),
                tone: 'information',
              },
            },
            {
              kind: 'note',
              text: t('contracts:effectSubmitLocks'),
              warning: true,
            },
            { kind: 'note', text: t('contracts:effectReopenAnytime') },
          ]}
        />
        <ConflictAlert
          command={command}
          title={t('contracts:contractNotSubmitted')}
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:submitForSignature')}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};
