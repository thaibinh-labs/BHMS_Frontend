import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import {
  versionCancelSchema,
  type PolicyVersion,
  type Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { monthLabel } from '../lib/billing-labels';

import { DialogButtons, WriteProblem } from './billing-fields';
import { BillingField, BillingForm, useBillingForm } from './billing-form';

/** Withdraws an approved price that no finalized charge uses; the server refuses otherwise. */
export const CancelVersionDialog = ({
  propertyId,
  service,
  version,
  close,
}: {
  propertyId: string;
  service: Service;
  version: PolicyVersion;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const form = useBillingForm({
    schema: versionCancelSchema,
    defaultValues: { reason: '', version: version.version },
    error: command.error,
    serverFields: { Reason: 'reason' },
  });

  const submit = async (input: { reason: string; version: number }) => {
    const outcome = await command.exec(() =>
      servicesApi.cancel(propertyId, service.id, version.id, input),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:cancelPrice')}
      description={t('billing:cancelPriceHelp', {
        month: monthLabel(version.startMonth),
      })}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <BillingField name="reason" label={t('billing:reason')}>
            {(field) => <Input maxLength={500} {...field} />}
          </BillingField>
          <WriteProblem
            title={t('billing:priceNotCancelled')}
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
            {t('billing:cancelPrice')}
          </Button>
        </DialogButtons>
      </BillingForm>
    </FormDialog>
  );
};
