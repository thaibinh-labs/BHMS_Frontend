import * as React from 'react';
import { Link } from 'react-router';

import { Fact } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { DialogButtons, WriteProblem } from '@/components/ui/form';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { SettlementResult } from '../api/invoice-contracts';
import { invoicesApi } from '../api/invoices';
import { useInvoiceCreateCommand } from '../hooks/use-invoice-command';
import { invoiceDetailHref } from '../lib/invoice-links';

/**
 * Makes the move-out settlement invoice of an ended Contract. It states what will change
 * first, then what did: drafts cancelled, prepaid days taken off, allocations returned.
 */
export const SettlementDialog = ({
  propertyId,
  contractId,
  close,
}: {
  propertyId: string;
  contractId: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  // The settlement also changes the Billing card on the Contract page.
  const command = useInvoiceCreateCommand(propertyId, 'property');
  const [result, setResult] = React.useState<SettlementResult>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = command.locked
      ? await command.resend<SettlementResult>()
      : await command.create('invoice.manage', () =>
          invoicesApi.settle(propertyId, contractId),
        );
    if (outcome?.result) setResult(outcome.result);
  };

  if (result)
    return (
      <FormDialog
        title={t('invoices:makeSettlement')}
        description={
          result.invoiceId
            ? t('invoices:settlementMade')
            : t('invoices:settlementNothingOwed')
        }
        close={close}
      >
        <FormDialogBody>
          <dl className="grid gap-form sm:grid-cols-3">
            <Fact label={t('invoices:cancelledDrafts')}>
              {result.cancelledDrafts}
            </Fact>
            <Fact label={t('invoices:reducedAmount')}>
              {formatMoney(result.reducedAmount, language)}
            </Fact>
            <Fact label={t('invoices:reversedAllocations')}>
              {result.reversedAllocations}
            </Fact>
          </dl>
          {result.invoiceId && (
            <Link
              className="text-primary underline-offset-4 hover:underline"
              to={invoiceDetailHref(propertyId, result.invoiceId)}
            >
              {t('invoices:openSettlementDraft')}
            </Link>
          )}
        </FormDialogBody>
        <FormDialogFooter>
          <Button icon={buttonIcons.confirm} type="button" onClick={close}>
            {t('common:close')}
          </Button>
        </FormDialogFooter>
      </FormDialog>
    );

  return (
    <FormDialog
      title={t('invoices:makeSettlement')}
      description={t('invoices:makeSettlementHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <ul className="list-inside list-disc space-y-1 text-body">
            <li>{t('invoices:settlementCancelsDrafts')}</li>
            <li>{t('invoices:settlementTakesOffDays')}</li>
            <li>{t('invoices:settlementReturnsMoney')}</li>
          </ul>
          <WriteProblem
            title={t('invoices:settlementNotMade')}
            uncertain={command.phase === 'uncertain'}
            error={command.error}
            fields={[]}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {command.phase === 'uncertain'
              ? t('invoices:checkAgain')
              : t('invoices:makeSettlement')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
