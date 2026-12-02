import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useTranslate } from '@/lib/i18n/instance';

import { meterUpdateSchema, type Meter } from '../api/meter-contracts';
import { metersApi } from '../api/meters';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

import { WriteProblem } from './billing-fields';
import { BillingField, BillingForm, useBillingForm } from './billing-form';

/** Code, serial and note; the Room and utility never change. */
export const EditMeterDialog = ({
  propertyId,
  meter,
  close,
}: {
  propertyId: string;
  meter: Meter;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const form = useBillingForm({
    schema: meterUpdateSchema,
    defaultValues: {
      code: meter.code,
      serial: meter.serial ?? '',
      note: meter.note ?? '',
      version: meter.version,
    },
    error: command.error,
    serverFields: { Code: 'code', Serial: 'serial', Note: 'note' },
    duplicate: { path: 'code', message: t('billing:meterCodeOrSerialTaken') },
  });
  const values = form.watch();
  const unchanged =
    values.code.trim() === meter.code &&
    values.serial.trim() === (meter.serial ?? '') &&
    values.note.trim() === (meter.note ?? '');

  const submit = async (input: typeof values) => {
    const outcome = await command.exec(() =>
      metersApi.update(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('billing:editMeter')}
      busy={command.busy}
      close={close}
    >
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <BillingField name="code" label={t('billing:meterCode')}>
            {(field) => <Input maxLength={32} {...field} />}
          </BillingField>
          <BillingField name="serial" label={t('billing:serialOptional')}>
            {(field) => <Input maxLength={64} {...field} />}
          </BillingField>
          <BillingField name="note" label={t('billing:noteOptional')}>
            {(field) => <Textarea maxLength={500} rows={2} {...field} />}
          </BillingField>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={['Code', 'Serial', 'Note']}
          />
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
            icon={buttonIcons.save}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || unchanged}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};
