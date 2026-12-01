import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import { chargesApi } from '../api/billing';
import {
  usageCorrectSchema,
  usageRecordSchema,
  type ChargeLine,
  type ContractCharges,
  type PeriodCharges,
} from '../api/charge-contracts';
import type { Period } from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { monthLabel } from '../lib/billing-labels';
import { missingQuantities } from '../lib/quantity-rows';

import { Labelled, WriteProblem } from './billing-fields';

/**
 * The quantity of a `quantity` service for one Contract, such as loads of laundry. A
 * recorded quantity is corrected with a reason; the old one stays.
 */
export const UsageDialog = ({
  propertyId,
  period,
  contract,
  line,
  serviceName,
  close,
}: {
  propertyId: string;
  period: Period;
  contract: ContractCharges;
  line: ChargeLine;
  serviceName: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useBillingWriteCommand(propertyId);
  const usage = contract.usages.find(
    (item) => item.serviceId === line.serviceId,
  );
  const [quantity, setQuantity] = React.useState(usage?.quantity ?? '');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<'quantity' | 'reason', string>>
  >({});

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = usage
      ? usageCorrectSchema.safeParse({ quantity, reason })
      : usageRecordSchema.safeParse({
          contractId: contract.contractId,
          serviceId: line.serviceId,
          quantity,
        });

    if (!parsed.success) {
      const next: Partial<Record<'quantity' | 'reason', string>> = {};
      for (const issue of parsed.error.issues)
        next[issue.path?.[0] as 'quantity' | 'reason'] ??=
          formatValidationIssue(issue, t);
      setErrors(next);

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      usage
        ? chargesApi.correctUsage(propertyId, period.id, usage.id, {
            quantity,
            reason,
          })
        : chargesApi.recordUsage(propertyId, period.id, {
            contractId: contract.contractId,
            serviceId: line.serviceId,
            quantity,
          }),
    );
    if (outcome?.result) close();
  };

  const typed = /^\d+$/.test(quantity.trim()) ? BigInt(quantity.trim()) : null;
  const price = line.unitPrice ? BigInt(line.unitPrice) : null;

  return (
    <FormDialog
      title={usage ? t('billing:correctQuantity') : t('billing:enterQuantity')}
      description={t('billing:quantityOf', {
        service: serviceName,
        contract: contract.contractCode,
        room: contract.roomCode,
        month: monthLabel(period.code),
      })}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:quantity')}
            hint={
              typed !== null && price !== null
                ? t('billing:quantityTimesPrice', {
                    amount: formatRent(String(typed * price), language),
                  })
                : undefined
            }
            error={errors.quantity ?? command.error?.fieldErrors.Quantity?.[0]}
          >
            <Input
              inputMode="numeric"
              maxLength={18}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </Labelled>
          {usage && (
            <Labelled
              label={t('billing:reason')}
              error={errors.reason ?? command.error?.fieldErrors.Reason?.[0]}
            >
              <Input
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </Labelled>
          )}
          <WriteProblem
            title={t('billing:quantityNotSaved')}
            error={command.error}
            fields={['Quantity', 'Reason']}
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
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** Stores one ended Contract's charges now, so its settlement can be invoiced at once. */
export const FinalizeContractDialog = ({
  propertyId,
  period,
  contract,
  close,
}: {
  propertyId: string;
  period: Period;
  contract: ContractCharges;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useBillingWriteCommand(propertyId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.exec(() =>
      chargesApi.finalizeContract(propertyId, period.id, contract.contractId),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:finalizeContractTitle')}
      description={t('billing:finalizeContractOf', {
        contract: contract.contractCode,
        room: contract.roomCode,
      })}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <ImpactNote
            changes={[
              {
                subject: t('billing:chargesOfContract'),
                from: { label: t('billing:notFinal') },
                to: { label: t('billing:final'), tone: 'success' },
              },
            ]}
            notices={[
              t('billing:finalizeContractTotal', {
                total: formatRent(contract.total, language),
                count: contract.charges.length,
              }),
              t('billing:finalizeContractEffect'),
            ]}
          />
          <WriteProblem
            title={t('billing:notFinalized')}
            error={command.error}
            fields={[]}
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
            {t('billing:finalizeContract')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * Stores every remaining Contract's charges for good and locks the period. The server does
 * it all or nothing; a stale version asks the user to reload.
 */
export const FinalizePeriodDialog = ({
  propertyId,
  period,
  charges,
  close,
  reload,
}: {
  propertyId: string;
  period: Period;
  charges: PeriodCharges;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useBillingWriteCommand(propertyId);
  const remaining = charges.contracts.filter((contract) => !contract.finalized);
  // Neither stops the server; both are easy to miss and cannot be fixed after finalizing.
  const empty = remaining.filter((contract) => contract.charges.length === 0);
  const unentered = missingQuantities(charges);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.exec(() =>
      chargesApi.finalize(propertyId, period.id, period.version),
    );
    if (outcome?.result) close();
    else if (
      outcome?.error?.kind === 'concurrency-conflict' ||
      outcome?.error?.kind === 'lifecycle-conflict'
    )
      reload();
  };

  return (
    <FormDialog
      title={t('billing:finalizePeriodOf', { month: monthLabel(period.code) })}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          {(empty.length > 0 || unentered > 0) && (
            <Alert variant="warning">
              <AlertTitle>{t('billing:checkBeforeFinalizing')}</AlertTitle>
              <AlertDescription>
                {empty.length > 0 && (
                  <p>
                    {t('billing:finalizeNoCharges', {
                      rooms: empty
                        .map((contract) => contract.roomCode)
                        .join(', '),
                    })}
                  </p>
                )}
                {unentered > 0 && (
                  <p>
                    {t('billing:finalizeMissingQuantities', {
                      count: unentered,
                    })}
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}
          <ImpactNote
            changes={[
              {
                subject: t('billing:period'),
                from: { label: t('billing:periodOpen'), tone: 'information' },
                to: { label: t('billing:periodFinalized') },
              },
            ]}
            notices={[
              t('billing:finalizePeriodTotal', {
                count: remaining.length,
                total: formatRent(
                  String(
                    remaining.reduce(
                      (sum, contract) => sum + BigInt(contract.total),
                      0n,
                    ),
                  ),
                  language,
                ),
              }),
              t('billing:finalizePeriodLocks'),
              t('billing:invoicesComeLater'),
            ]}
          />
          <WriteProblem
            title={t('billing:notFinalized')}
            error={command.error}
            fields={[]}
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
            {t('billing:finalizePeriod')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
