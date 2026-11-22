import * as React from 'react';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-time-picker';
import { DialogFooter } from '@/components/ui/dialog';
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
import { formatDateTime, formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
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
  depositMethodLabel,
  depositStatusLabel,
  depositStatusTone,
} from '../lib/contract-labels';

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
      description={t('contracts:recordDepositHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
        <FormLabelled label={t('contracts:amountVnd')}>
          <Input
            readOnly
            aria-label={t('contracts:amountVnd')}
            value={agreed}
            aria-describedby="deposit-amount-help"
          />
          <p
            id="deposit-amount-help"
            className="text-metadata text-muted-foreground"
          >
            {t('contracts:theAmountMustEqualTheAgreedDeposit')}
          </p>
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
            {t('contracts:recordDeposit')}
          </Button>
        </DialogFooter>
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
      description={t('contracts:voidDepositHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => void submit(event)}
      >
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
        {error && error.kind !== 'validation' && (
          <Alert variant="warning">
            <AlertTitle>{t('contracts:depositNotVoided')}</AlertTitle>
            <AlertDescription>{error.detail ?? error.title}</AlertDescription>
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
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:voidDeposit')}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * The deposit actually collected, apart from the agreed term. It is not a Payment and
 * never offsets a Debt, so no refund or deduction control exists here. Recording and
 * voiding need `deposit.record`, which the Cashier has; the server decides.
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
  const language = useLanguage();
  const context = usePropertyContext();
  const [dialog, setDialog] = React.useState<'record' | 'void'>();

  const agreed = contract.terms.agreedDepositAmount;
  const standing = contract.deposits.find(
    (deposit) => deposit.status !== 'voided',
  );
  const open =
    contract.status === 'draft' || contract.status === 'pending_signature';
  const canWrite = context.can('deposit.record') && open;
  const money = (amount: string) => formatRent(amount, language);
  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });

  const state = standing
    ? standing.status === 'held'
      ? t('contracts:depositHeld')
      : t('contracts:depositCollected')
    : agreed === null
      ? t('contracts:noAgreedDepositYet')
      : agreed === '0'
        ? t('contracts:noDepositAgreed')
        : t('contracts:depositNotCollectedYet');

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

      <Card className="min-w-0 p-card">
        <PageSection title={t('contracts:deposit')}>
          <div className="space-y-form border-t pt-form">
            <p className="text-body font-medium">{state}</p>
            {agreed !== null && agreed !== '0' && (
              <p className="text-body text-muted-foreground">
                {t('contracts:agreedDepositValue', { v0: money(agreed) })}
              </p>
            )}
            {standing?.status === 'collected' && (
              <Alert variant="default">
                <AlertDescription>
                  {t('contracts:aDepositStandsSoTheTermsAreLocked')}
                </AlertDescription>
              </Alert>
            )}
            {standing?.status === 'held' && (
              <p className="text-body text-muted-foreground">
                {t('contracts:theDepositIsHeldNotRefundedOrDeducted')}
              </p>
            )}
            <div className="flex flex-wrap gap-toolbar">
              {canWrite && !standing && agreed !== null && agreed !== '0' && (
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
          </div>
        </PageSection>
      </Card>

      {contract.deposits.length > 0 && (
        <Card className="min-w-0 p-card">
          <PageSection title={t('contracts:depositHistory')}>
            <ul className="space-y-2 border-t pt-form">
              {contract.deposits.map((deposit) => (
                <li
                  key={deposit.id}
                  className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border p-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-body font-medium tabular-nums">
                      {money(deposit.amount)}
                    </p>
                    <p className="text-metadata text-muted-foreground">
                      {date(deposit.collectedOn)} ·{' '}
                      {depositMethodLabel(deposit.method, t)}
                      {deposit.reference ? ` · ${deposit.reference}` : ''}
                    </p>
                    {deposit.voidReason && (
                      <p className="text-metadata text-muted-foreground">
                        {t('contracts:voidedBecauseValue', {
                          v0: deposit.voidReason,
                        })}
                      </p>
                    )}
                  </div>
                  <StatusBadge
                    label={depositStatusLabel(deposit.status, t)}
                    tone={depositStatusTone(deposit.status)}
                  />
                </li>
              ))}
            </ul>
          </PageSection>
        </Card>
      )}
    </div>
  );
};
