import { useQuery } from '@tanstack/react-query';

import { ImpactNote } from '@/components/data-display';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { FormDialogBody } from '@/components/ui/dialog';
import {
  FormDialog,
  FormDialogColumns,
} from '@/components/ui/dialog/form-dialog';
import {
  ChoiceSelect,
  DialogButtons,
  DialogControl,
  DialogField,
  DialogForm,
  ReasonDialog,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { Input, MoneyInput } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import {
  adjustDirectionValues,
  adjustFormSchema,
  cancelIssuedSchema,
  type AdjustDirection,
  type AdjustValues,
  type Invoice,
} from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import {
  maxAllocations,
  refundSchema,
  reverseAllocationSchema,
  voidFormSchema,
  type Payment,
  type RefundValues,
  type VoidValues,
} from '../api/payment-contracts';
import { paymentsApi } from '../api/payments';
import { useInvoiceWriteCommand } from '../hooks/use-invoice-command';
import { paymentStatusLabel, paymentStatusTone } from '../lib/invoice-labels';

import { AllocationEditor } from './allocation-editor';
import { PaymentFields } from './payment-fields';

type Close = () => void;

/** Raises or lowers an issued invoice; a wrong adjustment is offset by another. */
export const AdjustDialog = ({
  propertyId,
  invoice,
  close,
}: {
  propertyId: string;
  invoice: Invoice;
  close: Close;
}) => {
  const t = useTranslate();
  const command = useInvoiceWriteCommand(propertyId);
  const form = useDialogForm<AdjustValues>({
    schema: adjustFormSchema,
    defaultValues: {
      direction: 'decrease',
      amount: '',
      description: '',
      reason: '',
      version: invoice.version,
    },
    error: command.error,
    serverFields: {
      Amount: 'amount',
      Description: 'description',
      Reason: 'reason',
    },
  });

  const save = async (values: AdjustValues) => {
    const outcome = await command.exec('invoice.correct', () =>
      invoicesApi.adjust(propertyId, invoice.id, values),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('invoices:adjustInvoice')}
      description={t('invoices:adjustInvoiceHelp')}
      busy={command.busy}
      close={close}
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          <div className="grid gap-form sm:grid-cols-2">
            <DialogControl name="direction">
              {(field, error) => (
                <ChoiceSelect
                  label={t('invoices:adjustDirection')}
                  value={field.value as AdjustDirection}
                  error={error}
                  onChange={field.onChange}
                  options={adjustDirectionValues.map((value) => ({
                    value,
                    label:
                      value === 'increase'
                        ? t('invoices:increase')
                        : t('invoices:decrease'),
                  }))}
                />
              )}
            </DialogControl>
            <DialogField name="amount" label={t('invoices:amount')}>
              {(field) => (
                <MoneyInput
                  maxLength={20}
                  className="min-h-11"
                  value={field.value as string}
                  onValueChange={field.onChange}
                />
              )}
            </DialogField>
          </div>
          <DialogField name="description" label={t('invoices:description')}>
            {(field) => (
              <Input
                className="min-h-11"
                maxLength={200}
                autoComplete="off"
                {...field}
              />
            )}
          </DialogField>
          <DialogField name="reason" label={t('invoices:reason')}>
            {(field) => <Textarea maxLength={500} rows={2} {...field} />}
          </DialogField>
          <WriteProblem
            title={t('invoices:notAdjusted')}
            error={command.error}
            fields={['Amount', 'Description', 'Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('invoices:adjust')}
          </Button>
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};

/** Cancels an issued invoice that nothing was paid to or adjusted on. */
export const CancelIssuedDialog = ({
  propertyId,
  invoice,
  close,
}: {
  propertyId: string;
  invoice: Invoice;
  close: Close;
}) => {
  const t = useTranslate();
  const command = useInvoiceWriteCommand(propertyId);

  return (
    <ReasonDialog
      title={t('invoices:cancelInvoice')}
      description={t('invoices:cancelInvoiceHelp')}
      reasonLabel={t('invoices:reason')}
      submitLabel={t('invoices:cancelInvoice')}
      problemTitle={t('invoices:invoiceNotCancelled')}
      schema={cancelIssuedSchema}
      defaultValues={{ reason: '', version: invoice.version }}
      command={command}
      onSubmit={async (input) => {
        const outcome = await command.exec('invoice.correct', () =>
          invoicesApi.cancelIssued(propertyId, invoice.id, input),
        );
        if (outcome?.result) close();
      }}
      close={close}
    />
  );
};

/** Takes one allocation back: the money is unallocated again and the invoice owes it. */
export const ReverseAllocationDialog = ({
  propertyId,
  payment,
  allocation,
  close,
}: {
  propertyId: string;
  payment: Payment;
  allocation: { id: string; invoiceCode: string | null; amount: string };
  close: Close;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useInvoiceWriteCommand(propertyId);

  return (
    <ReasonDialog
      title={t('invoices:reverseAllocation')}
      description={t('invoices:reverseAllocationHelp', {
        amount: formatMoney(allocation.amount, language),
        code: allocation.invoiceCode ?? t('invoices:invoice'),
      })}
      reasonLabel={t('invoices:reason')}
      submitLabel={t('invoices:reverseAllocation')}
      problemTitle={t('invoices:allocationNotReversed')}
      schema={reverseAllocationSchema}
      defaultValues={{ reason: '', version: payment.version }}
      command={command}
      onSubmit={async (input) => {
        const outcome = await command.exec('payment.correct', () =>
          paymentsApi.reverseAllocation(
            propertyId,
            payment.id,
            allocation.id,
            input,
          ),
        );
        if (outcome?.result) close();
      }}
      close={close}
    />
  );
};

/**
 * Voids a payment: every allocation is reversed. A payment recorded in its place keeps the
 * same Contract; `onReplaced` opens it.
 */
export const VoidPaymentDialog = ({
  propertyId,
  payment,
  onReplaced,
  close,
}: {
  propertyId: string;
  payment: Payment;
  onReplaced: (paymentId: string) => void;
  close: Close;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const command = useInvoiceWriteCommand(propertyId);
  const form = useDialogForm<VoidValues>({
    schema: voidFormSchema,
    defaultValues: {
      replace: false,
      reason: '',
      version: payment.version,
      replacement: {
        amount: payment.amount,
        paymentDate: businessToday(),
        method: payment.method,
        reference: '',
        note: '',
        allocations: [],
      },
    },
    error: command.error,
    serverFields: { Reason: 'reason' },
  });
  const replace = form.watch('replace');
  const amount = form.watch('replacement.amount');

  // shortcut: shows the first 100 invoices the Contract owes, the most one payment takes; page when a Contract owes more.
  const owed = useQuery({
    queryKey: invoiceKeys.owed(actor, propertyId, payment.contractId),
    queryFn: ({ signal }) =>
      paymentsApi.debt(
        propertyId,
        { contractId: payment.contractId, page: 1, pageSize: maxAllocations },
        signal,
      ),
    enabled: replace && Boolean(payment.contractId),
  });

  // The allocations still standing are the ones a void reverses.
  const standing = payment.allocations.filter(
    (row) => !row.reversed && row.reversesAllocationId === null,
  );
  const reversed = standing.reduce((sum, row) => sum + BigInt(row.amount), 0n);
  const codes = [
    ...new Set(standing.map((row) => row.invoiceCode ?? row.roomCode)),
  ].join(', ');

  const save = async (values: VoidValues) => {
    const outcome = await command.exec('payment.correct', () =>
      paymentsApi.void(propertyId, payment.id, values),
    );
    if (!outcome?.result) return;
    if (values.replace) onReplaced(outcome.result.id);
    else close();
  };

  return (
    <FormDialog
      title={t('invoices:voidPayment', { code: payment.code })}
      description={t('invoices:voidPaymentHelp')}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          <FormDialogColumns>
            <div className="space-y-form">
              <DialogField name="reason" label={t('invoices:reason')}>
                {(field) => <Textarea maxLength={500} rows={2} {...field} />}
              </DialogField>
              <DialogControl name="replace">
                {(field) => (
                  <label className="flex items-start gap-2 text-body">
                    <Checkbox
                      checked={field.value === true}
                      onCheckedChange={(on) => field.onChange(on === true)}
                    />
                    {t('invoices:recordReplacement')}
                  </label>
                )}
              </DialogControl>
              {replace && (
                <>
                  <PaymentFields prefix="replacement." />
                  <DialogField
                    name="replacement.note"
                    label={t('invoices:noteOptional')}
                  >
                    {(field) => (
                      <Textarea maxLength={500} rows={2} {...field} />
                    )}
                  </DialogField>
                </>
              )}
            </div>
            <div className="min-w-0 space-y-form">
              <ImpactNote
                changes={[
                  {
                    subject: t('invoices:payment'),
                    from: {
                      label: paymentStatusLabel(payment.status, t),
                      tone: paymentStatusTone(payment.status),
                    },
                    to: {
                      label: paymentStatusLabel('voided', t),
                      tone: paymentStatusTone('voided'),
                    },
                  },
                ]}
                notices={[
                  standing.length
                    ? t('invoices:voidReverses', {
                        amount: formatMoney(String(reversed), language),
                        codes,
                      })
                    : t('invoices:voidReversesNothing'),
                ]}
              />
              {replace && payment.contractId && (
                <>
                  <QueryState
                    pending={owed.isPending}
                    error={owed.error}
                    retry={() => void owed.refetch()}
                  />
                  {owed.data && (
                    <AllocationEditor
                      name="replacement.allocations"
                      rows={owed.data.items}
                      available={amount}
                    />
                  )}
                </>
              )}
            </div>
          </FormDialogColumns>
          <WriteProblem
            title={t('invoices:paymentNotVoided')}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            tone="danger"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('invoices:voidPaymentAction')}
          </Button>
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};

/** Pays part of the unallocated money back to the tenant. */
export const RefundDialog = ({
  propertyId,
  payment,
  close,
}: {
  propertyId: string;
  payment: Payment;
  close: Close;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useInvoiceWriteCommand(propertyId);
  const unallocated = Number(payment.unallocated);
  const form = useDialogForm<RefundValues>({
    schema: refundSchema(unallocated),
    defaultValues: {
      amount: payment.unallocated,
      refundDate: businessToday(),
      method: payment.method,
      reference: '',
      reason: '',
      version: payment.version,
    },
    error: command.error,
    serverFields: {
      Amount: 'amount',
      RefundDate: 'refundDate',
      Method: 'method',
      Reference: 'reference',
      Reason: 'reason',
    },
  });

  const save = async (values: RefundValues) => {
    const outcome = await command.exec('payment.correct', () =>
      paymentsApi.refund(propertyId, payment.id, unallocated, values),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('invoices:refundPayment', { code: payment.code })}
      description={t('invoices:unallocatedOf', {
        amount: formatMoney(payment.unallocated, language),
      })}
      busy={command.busy}
      close={close}
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          <PaymentFields
            date={{ name: 'refundDate', label: 'invoices:refundDate' }}
          />
          <DialogField name="reason" label={t('invoices:reason')}>
            {(field) => <Textarea maxLength={500} rows={2} {...field} />}
          </DialogField>
          <WriteProblem
            title={t('invoices:notRefunded')}
            error={command.error}
            fields={['Amount', 'RefundDate', 'Method', 'Reference', 'Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('invoices:refund')}
          </Button>
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};
