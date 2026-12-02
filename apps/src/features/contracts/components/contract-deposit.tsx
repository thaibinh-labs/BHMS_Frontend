import { Lock } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  type DataTableColumn,
} from '@/components/data-display';
import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';

import {
  depositMethodSchema,
  depositMethodValues,
  depositRecordSchema,
  depositVoidSchema,
  type Contract,
  type ContractDeposit as Deposit,
} from '../api/contract-contracts';
import { contractsApi } from '../api/contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  contractDepositState,
  depositMethodLabel,
  depositStateLabel,
  depositStateTone,
  depositStatusLabel,
  depositStatusTone,
} from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

type Field = 'collectedOn' | 'method' | 'reference';

const RecordDialog = ({
  propertyId,
  contract,
  agreed,
  close,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  agreed: string;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [collectedOn, setCollectedOn] = React.useState(businessToday());
  const [method, setMethod] =
    React.useState<(typeof depositMethodValues)[number]>('cash');
  const [reference, setReference] = React.useState('');
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>(
    {},
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = depositRecordSchema.safeParse({
      amount: agreed,
      collectedOn,
      method,
      reference,
    });

    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};

      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        next[field] ??= formatValidationIssue(issue, t);
      }

      setErrors(next);

      return;
    }

    setErrors({});

    const outcome = await command.exec('deposit.record', () =>
      contractsApi.recordDeposit(propertyId, contract.id, {
        amount: agreed,
        collectedOn,
        method,
        reference,
      }),
    );
    if (outcome?.result) close();
    else if (
      outcome?.error?.kind === 'duplicate-conflict' ||
      outcome?.error?.kind === 'lifecycle-conflict'
    )
      reload();
  };

  const error = command.error;
  const serverField = (name: string) => error?.fieldErrors[name]?.[0];

  return (
    <FormDialog
      title={t('contracts:recordDeposit')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <FormLabelled label={t('contracts:amountVnd')}>
            <Input
              readOnly
              aria-label={t('contracts:amountVnd')}
              value={agreed}
            />
            {serverField('Amount') && (
              <p role="alert" className="text-metadata text-destructive">
                {serverField('Amount')}
              </p>
            )}
          </FormLabelled>
          <DatePicker
            label={t('contracts:collectedOn')}
            name="collectedOn"
            value={collectedOn}
            max={businessToday()}
            timeZone="Asia/Ho_Chi_Minh"
            error={errors.collectedOn ?? serverField('CollectedOn')}
            onValueChange={setCollectedOn}
          />
          <FormLabelled label={t('contracts:depositMethod')}>
            <Select
              value={method}
              onValueChange={(value) =>
                setMethod(depositMethodSchema.parse(value))
              }
            >
              <SelectTrigger aria-label={t('contracts:depositMethod')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {depositMethodValues.map((value) => (
                  <SelectItem key={value} value={value}>
                    {depositMethodLabel(value, t)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormLabelled>
          <FormLabelled
            label={
              method === 'bank_transfer'
                ? t('contracts:transactionReference')
                : t('contracts:receiptNumberOptional')
            }
          >
            <Input
              maxLength={200}
              value={reference}
              aria-invalid={Boolean(errors.reference) || undefined}
              onChange={(event) => setReference(event.target.value)}
            />
            {(errors.reference ?? serverField('Reference')) && (
              <p role="alert" className="text-metadata text-destructive">
                {errors.reference ?? serverField('Reference')}
              </p>
            )}
          </FormLabelled>
          <ImpactNote
            changes={[
              {
                subject: t('contracts:subjectDeposit'),
                from: {
                  label: depositStateLabel('notCollected', t),
                  tone: 'warning' as const,
                },
                to: {
                  label: depositStateLabel('collected', t),
                  tone: 'information',
                },
              },
            ]}
            notices={[t('contracts:effectDepositLocks')]}
          />
          {error && error.kind !== 'validation' && (
            <Alert variant="warning">
              <AlertTitle>{t('contracts:depositNotRecorded')}</AlertTitle>
              <AlertDescription>
                {error.kind === 'duplicate-conflict'
                  ? t('contracts:aDepositAlreadyStands')
                  : error.detail ?? error.title}
              </AlertDescription>
            </Alert>
          )}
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:recordDeposit')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

const FormLabelled = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="block space-y-1 text-body">
    <span>{label}</span>
    {children}
  </label>
);

const VoidDialog = ({
  propertyId,
  contract,
  deposit,
  close,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  deposit: Deposit;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = depositVoidSchema.safeParse({ reason });

    if (!parsed.success) {
      setProblem(formatValidationIssue(parsed.error.issues[0], t));

      return;
    }

    setProblem(undefined);

    const outcome = await command.exec('deposit.record', () =>
      contractsApi.voidDeposit(
        propertyId,
        contract.id,
        deposit.id,
        parsed.data,
      ),
    );
    if (outcome?.result) close();
    else if (
      outcome?.error?.kind === 'lifecycle-conflict' ||
      outcome?.error?.kind === 'not-found'
    )
      reload();
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('contracts:voidDeposit')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <FormLabelled label={t('contracts:voidReason')}>
            <Input
              maxLength={500}
              value={reason}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => {
                setReason(event.target.value);
                setProblem(undefined);
              }}
            />
          </FormLabelled>
          {(problem ?? error?.fieldErrors.Reason?.[0]) && (
            <p role="alert" className="text-metadata text-destructive">
              {problem ?? error?.fieldErrors.Reason?.[0]}
            </p>
          )}
          <ImpactNote
            changes={[
              {
                subject: t('contracts:subjectDeposit'),
                from: {
                  label: depositStatusLabel(deposit.status, t),
                  tone: depositStatusTone(deposit.status),
                },
                to: { label: depositStatusLabel('voided', t) },
              },
            ]}
            notices={[t('contracts:voidDepositHelp')]}
          />
          {error && error.kind !== 'validation' && (
            <Alert variant="warning">
              <AlertTitle>{t('contracts:depositNotVoided')}</AlertTitle>
              <AlertDescription>{error.detail ?? error.title}</AlertDescription>
            </Alert>
          )}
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
            icon={buttonIcons.remove}
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:voidDeposit')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * The deposit actually collected, apart from the agreed term. It is not a Payment and
 * never offsets a Debt, so no refund or deduction control exists here. Recording and
 * voiding need `deposit.record`, which the Cashier has; the server decides. The state card
 * follows the life of the deposit: agreed, collected, held.
 */
export const ContractDeposit = ({
  propertyId,
  contract,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  reload: () => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const context = usePropertyContext();
  const [dialog, setDialog] = React.useState<'record' | 'void'>();

  const agreed = contract.terms.agreedDepositAmount;
  const standing = contract.deposits.find(
    (deposit) => deposit.status !== 'voided',
  );
  const state = contractDepositState(contract);
  const open =
    contract.status === 'draft' || contract.status === 'pending_signature';
  const canWrite = context.can('deposit.record') && open;

  const columns: DataTableColumn<Contract['deposits'][number]>[] = [
    {
      id: 'collectedOn',
      header: t('contracts:collectedOn'),
      cell: (deposit) => format.date(deposit.collectedOn),
    },
    {
      id: 'amount',
      header: t('contracts:amount'),
      cell: (deposit) => (
        <span className="tabular-nums">{format.money(deposit.amount)}</span>
      ),
      className: 'text-right',
    },
    {
      id: 'method',
      header: t('contracts:depositMethod'),
      cell: (deposit) => depositMethodLabel(deposit.method, t),
    },
    {
      id: 'reference',
      header: t('contracts:transactionReference'),
      cell: (deposit) => deposit.reference ?? '—',
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (deposit) => (
        <div className="space-y-1">
          <StatusBadge
            label={depositStatusLabel(deposit.status, t)}
            tone={depositStatusTone(deposit.status)}
          />
          {deposit.voidReason && (
            <p className="text-metadata text-muted-foreground">
              {t('contracts:voidedBecauseValue', { v0: deposit.voidReason })}
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-section">
      {dialog === 'record' && agreed && (
        <RecordDialog
          propertyId={propertyId}
          contract={contract}
          agreed={agreed}
          close={() => setDialog(undefined)}
          reload={reload}
        />
      )}
      {dialog === 'void' && standing && (
        <VoidDialog
          propertyId={propertyId}
          contract={contract}
          deposit={standing}
          close={() => setDialog(undefined)}
          reload={reload}
        />
      )}

      <Card className="min-w-0 space-y-form p-card">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            label={depositStateLabel(state, t)}
            tone={depositStateTone(state)}
          />
        </div>
        {agreed !== null && (
          <p className="text-section-title tabular-nums">
            {format.money(standing?.amount ?? agreed)}
          </p>
        )}
        {state === 'unset' && (
          <div className="space-y-2">
            <p className="text-body text-muted-foreground">
              {t('contracts:noAgreedDepositYet')}
            </p>
          </div>
        )}
        {state === 'none' && (
          <p className="text-body text-muted-foreground">
            {t('contracts:depositNoneHelp')}
          </p>
        )}
        {state === 'notCollected' && (
          <p className="text-body text-muted-foreground">
            {t('contracts:depositNotCollectedHelp')}
          </p>
        )}
        {standing?.status === 'collected' && (
          <>
            <p className="text-body text-muted-foreground">
              {format.date(standing.collectedOn)} ·{' '}
              {depositMethodLabel(standing.method, t)}
              {standing.reference ? ` · ${standing.reference}` : ''}
            </p>
            <p className="inline-flex items-center gap-1 text-metadata text-muted-foreground">
              <Lock aria-hidden="true" className="size-3.5" />
              {t('contracts:aDepositStandsSoTheTermsAreLocked')}
            </p>
          </>
        )}
        {standing?.status === 'held' && (
          <p className="text-body text-muted-foreground">
            {contract.signedOn
              ? t('contracts:depositHeldSince', {
                  v0: format.date(contract.signedOn),
                })
              : t('contracts:theDepositIsHeldNotRefundedOrDeducted')}
          </p>
        )}
        <div className="flex flex-wrap gap-toolbar">
          {canWrite && state === 'notCollected' && (
            <Button type="button" onClick={() => setDialog('record')}>
              {t('contracts:recordDeposit')}
            </Button>
          )}
          {canWrite && standing?.status === 'collected' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog('void')}
            >
              {t('contracts:voidDeposit')}
            </Button>
          )}
        </div>
      </Card>

      {contract.deposits.length > 0 && (
        <Card className="min-w-0 space-y-form p-card">
          <div className="flex items-center gap-2">
            <h3 className="text-section-title">
              {t('contracts:depositHistory')}
            </h3>
            <Badge variant="secondary">{contract.deposits.length}</Badge>
          </div>
          <DataTable
            label={t('contracts:depositHistory')}
            data={contract.deposits}
            columns={columns}
            getRowId={(deposit) => deposit.id}
          />
        </Card>
      )}
    </div>
  );
};
