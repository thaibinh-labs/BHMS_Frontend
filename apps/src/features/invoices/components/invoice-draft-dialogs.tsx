import * as React from 'react';

import { Fact } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  ReasonDialog,
  WriteProblem,
} from '@/components/ui/form';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import { draftCancelSchema, type Invoice } from '../api/invoice-contracts';
import { invoicesApi } from '../api/invoices';
import { useInvoiceWriteCommand } from '../hooks/use-invoice-command';

/** Issues a draft: it gets its code and never changes again, so the dialog states the total. */
export const IssueDialog = ({
  propertyId,
  invoice,
  close,
}: {
  propertyId: string;
  invoice: Invoice;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useInvoiceWriteCommand(propertyId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.exec('invoice.manage', () =>
      invoicesApi.issue(propertyId, invoice.id, invoice.version),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('invoices:issueInvoice')}
      description={t('invoices:issueInvoiceHelp')}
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
          <dl className="grid gap-form sm:grid-cols-2">
            <Fact label={t('invoices:total')}>
              {formatMoney(invoice.total, language)}
            </Fact>
            <Fact label={t('invoices:dueDate')}>
              {formatDay(invoice.dueDate)}
            </Fact>
          </dl>
          <WriteProblem
            title={t('invoices:invoiceNotIssued')}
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
            {t('invoices:issueInvoice')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};

/** Cancels a draft, which frees its sources for another draft. */
export const CancelDraftDialog = ({
  propertyId,
  invoice,
  close,
}: {
  propertyId: string;
  invoice: Invoice;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useInvoiceWriteCommand(propertyId);

  const submit = async (input: { reason: string; version: number }) => {
    const outcome = await command.exec('invoice.manage', () =>
      invoicesApi.cancelDraft(propertyId, invoice.id, input),
    );
    if (outcome?.result) close();
  };

  return (
    <ReasonDialog
      title={t('invoices:cancelDraft')}
      description={t('invoices:cancelDraftHelp')}
      reasonLabel={t('invoices:reason')}
      submitLabel={t('invoices:cancelDraft')}
      problemTitle={t('invoices:draftNotCancelled')}
      schema={draftCancelSchema}
      defaultValues={{ reason: '', version: invoice.version }}
      command={command}
      onSubmit={submit}
      close={close}
    />
  );
};
