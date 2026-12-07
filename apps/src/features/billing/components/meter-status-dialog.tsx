import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import {
  DialogField,
  DialogForm,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import { meterStatusSchema, type Meter } from '../api/meter-contracts';
import { metersApi } from '../api/meters';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { meterStatusLabel, meterStatusTone } from '../lib/billing-labels';

type StatusValues = { isActive: boolean; reason: string; version: number };

/** Stops an active Meter or puts an inactive one back to use, with a reason. */
export const MeterStatusDialog = ({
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
  const activate = meter.status === 'inactive';
  const form = useDialogForm({
    schema: meterStatusSchema,
    defaultValues: { isActive: activate, reason: '', version: meter.version },
    error: command.error,
    serverFields: { Reason: 'reason' },
  });

  const submit = async (input: StatusValues) => {
    const outcome = await command.exec(() =>
      metersApi.setStatus(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const title = activate ? t('billing:resumeMeter') : t('billing:stopMeter');

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <DialogForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <DialogField name="reason" label={t('billing:reason')}>
            {(field) => <Input maxLength={500} {...field} />}
          </DialogField>
          <ImpactNote
            changes={[
              {
                subject: meter.code,
                from: {
                  label: meterStatusLabel(meter.status, t),
                  tone: meterStatusTone(meter.status),
                },
                to: {
                  label: meterStatusLabel(activate ? 'active' : 'inactive', t),
                  tone: meterStatusTone(activate ? 'active' : 'inactive'),
                },
              },
            ]}
            notices={[
              activate
                ? t('billing:resumeMeterEffect')
                : t('billing:stopMeterEffect'),
            ]}
          />
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            action="cancel"
            type="button"
            disabled={command.busy}
            onClick={close}
          />
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            tone={activate ? undefined : 'danger'}
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {title}
          </Button>
        </FormDialogFooter>
      </DialogForm>
    </FormDialog>
  );
};
