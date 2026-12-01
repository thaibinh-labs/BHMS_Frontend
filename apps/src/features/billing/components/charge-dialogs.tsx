import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import { chargesApi } from '../api/billing';
import type { ContractCharges, PeriodCharges } from '../api/charge-contracts';
import type { Period } from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { monthLabel } from '../lib/billing-labels';
import { missingQuantities } from '../lib/month-figures';

import { WriteProblem } from './billing-fields';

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
