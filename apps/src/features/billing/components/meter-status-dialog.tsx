import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import { metersApi } from '../api/billing';
import { meterStatusSchema, type Meter } from '../api/meter-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { meterStatusLabel, meterStatusTone } from '../lib/billing-labels';

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  serverError,
} from './billing-fields';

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
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { isActive: activate, reason, version: meter.version };
    const parsed = meterStatusSchema.safeParse(input);

    if (!parsed.success) {
      setProblem(fieldIssues<'reason'>(parsed.error, t).reason);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      metersApi.setStatus(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const title = activate ? t('billing:resumeMeter') : t('billing:stopMeter');

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:reason')}
            error={problem ?? serverError(command.error, 'Reason')}
          >
            <Input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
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
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            variant={activate ? 'default' : 'destructive'}
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {title}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
