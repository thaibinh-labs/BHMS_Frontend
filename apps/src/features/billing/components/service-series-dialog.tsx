import * as React from 'react';

import { Button } from '@/components/ui/button';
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

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  DialogButtons,
} from './billing-fields';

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
  const [name, setName] = React.useState('');
  const [timing, setTiming] = React.useState<ChargeTiming>('arrears');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = seriesCreateSchema.safeParse({ name, timing });

    if (!parsed.success) {
      setProblem(fieldIssues<'name'>(parsed.error, t).name);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      servicesApi.addSeries(propertyId, service.id, parsed.data),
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
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:seriesName')}
            error={problem ?? command.error?.fieldErrors.Name?.[0]}
          >
            <Input
              maxLength={100}
              value={name}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </Labelled>
          <SegmentedControl
            legend={t('billing:chargeTiming')}
            name="timing"
            value={timing}
            onChange={setTiming}
            hint={timingHelp(timing, t)}
            options={chargeTimingValues.map((value) => ({
              value,
              label: timingLabel(value, t),
            }))}
          />
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:addPriceSeries')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
