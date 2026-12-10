import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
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
import { useTranslate } from '@/lib/i18n/instance';

import {
  adjustDirectionValues,
  adjustFormSchema,
  cancelIssuedSchema,
  type AdjustDirection,
  type AdjustValues,
  type Invoice,
} from '../api/invoice-contracts';
import { invoicesApi } from '../api/invoices';
import { useInvoiceWriteCommand } from '../hooks/use-invoice-command';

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
