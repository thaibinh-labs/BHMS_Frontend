import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { PickerField } from '@/components/data-display';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import {
  FormDialog,
  FormDialogColumns,
} from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  DialogField,
  DialogForm,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { debtApi } from '@/features/invoices/api/debt';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { invoiceKeys } from '../api/invoice-keys';
import {
  maxAllocations,
  paymentRecordSchema,
  type PaymentRecordValues,
} from '../api/payment-contracts';
import { paymentsApi } from '../api/payments';
import { useInvoiceCreateCommand } from '../hooks/use-invoice-command';

import { AllocationEditor } from './allocation-editor';
import { ContractPickerDialog } from './contract-picker';
import { PaymentFields } from './payment-fields';

const serverFields = {
  ContractId: 'contractId',
  Amount: 'amount',
  PaymentDate: 'paymentDate',
  Method: 'method',
  Reference: 'reference',
  Note: 'note',
  Allocations: 'allocations',
} as const;

/**
 * Records money received. Opened from an invoice, it belongs to that invoice's Contract and
 * starts with what the invoice still owes; otherwise a Contract can be picked, or none, and
 * the money allocated later.
 */
export const RecordPaymentDialog = ({
  propertyId,
  invoice,
  onRecorded,
  close,
}: {
  propertyId: string;
  invoice?: {
    id: string;
    contractId: string;
    contractCode: string;
    outstanding: string;
  };
  onRecorded: (paymentId: string) => void;
  close: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const command = useInvoiceCreateCommand(propertyId);
  const [picking, setPicking] = React.useState(false);
  const [contractCode, setContractCode] = React.useState(
    invoice?.contractCode ?? null,
  );

  const form = useDialogForm<PaymentRecordValues>({
    schema: paymentRecordSchema,
    defaultValues: {
      contractId: invoice?.contractId ?? '',
      amount: invoice?.outstanding ?? '',
      paymentDate: businessToday(),
      method: 'cash',
      reference: '',
      note: '',
      allocations: [],
    },
    error: command.error,
    serverFields,
  });
  const { contractId, amount } = form.watch();

  // shortcut: shows the first 100 invoices the Contract owes, the most one payment takes; page when a Contract owes more.
  const owed = useQuery({
    queryKey: invoiceKeys.owed(actor, propertyId, contractId || null),
    queryFn: ({ signal }) =>
      debtApi.search(
        propertyId,
        { contractId, page: 1, pageSize: maxAllocations },
        signal,
      ),
    enabled: Boolean(contractId),
  });

  const save = async (values: PaymentRecordValues) => {
    const outcome = command.locked
      ? await command.resend<{ id: string }>()
      : await command.create('payment.record', () =>
          paymentsApi.record(propertyId, values),
        );
    if (outcome?.result) onRecorded(outcome.result.id);
  };

  return (
    <FormDialog
      title={t('invoices:recordPayment')}
      description={t('invoices:recordPaymentHelp')}
      busy={command.busy}
      close={close}
      size="xl"
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
            <FormDialogColumns>
              <div className="space-y-form">
                <PickerField
                  label={t('invoices:contractOptional')}
                  value={contractCode}
                  placeholder={t('invoices:noContract')}
                  disabled={Boolean(invoice) || command.locked}
                  onOpen={() => setPicking(true)}
                />
                <PaymentFields />
                <DialogField name="note" label={t('invoices:noteOptional')}>
                  {(field) => <Textarea maxLength={500} rows={2} {...field} />}
                </DialogField>
              </div>
              <div className="min-w-0 space-y-form">
                {contractId ? (
                  <>
                    <QueryState
                      pending={owed.isPending}
                      error={owed.error}
                      retry={() => void owed.refetch()}
                    />
                    {owed.data && (
                      <AllocationEditor
                        rows={owed.data.items}
                        available={amount}
                        initial={
                          invoice ? { [invoice.id]: invoice.outstanding } : {}
                        }
                      />
                    )}
                  </>
                ) : (
                  <p className="text-body text-muted-foreground">
                    {t('invoices:pickContractToAllocate')}
                  </p>
                )}
              </div>
            </FormDialogColumns>
          </fieldset>
          <WriteProblem
            title={t('invoices:paymentNotRecorded')}
            uncertain={command.phase === 'uncertain'}
            error={command.error}
            fields={Object.keys(serverFields)}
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
              : t('invoices:recordPayment')}
          </Button>
        </DialogButtons>
      </DialogForm>
      {picking && (
        <ContractPickerDialog
          propertyId={propertyId}
          close={() => setPicking(false)}
          onPick={(contract) => {
            form.setValue('contractId', contract.id);
            setContractCode(contract.code);
            setPicking(false);
          }}
        />
      )}
    </FormDialog>
  );
};
