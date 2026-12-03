import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useTranslate } from '@/lib/i18n/instance';

import {
  chargeTimingValues,
  seriesCreateSchema,
  type ChargeTiming,
  type Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { timingHelp, timingLabel } from '../lib/billing-labels';

import { DialogButtons, WriteProblem } from './billing-fields';
import {
  BillingControl,
  BillingField,
  BillingForm,
  useBillingForm,
} from './billing-form';

/** Another price list of the same service; its timing never changes afterwards. */
export const AddSeriesDialog = ({
  propertyId,
  service,
  close,
}: {
  propertyId: string;
  service: Service;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const form = useBillingForm({
    schema: seriesCreateSchema,
    defaultValues: { name: '', timing: 'arrears' as ChargeTiming },
    error: command.error,
    serverFields: { Name: 'name' },
  });

  const submit = async (input: { name: string; timing: ChargeTiming }) => {
    const outcome = await command.exec(() =>
      servicesApi.addSeries(propertyId, service.id, input),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:addPriceSeries')}
      description={t('billing:addPriceSeriesHelp')}
      busy={command.busy}
      close={close}
    >
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <BillingField name="name" label={t('billing:seriesName')}>
            {(field) => <Input maxLength={100} {...field} />}
          </BillingField>
          <BillingControl name="timing">
            {(field, error) => (
              <SegmentedControl
                legend={t('billing:chargeTiming')}
                name="timing"
                value={field.value}
                onChange={field.onChange}
                error={error}
                hint={timingHelp(field.value, t)}
                options={chargeTimingValues.map((value) => ({
                  value,
                  label: timingLabel(value, t),
                }))}
              />
            )}
          </BillingControl>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.add}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:addPriceSeries')}
          </Button>
        </DialogButtons>
      </BillingForm>
    </FormDialog>
  );
};
