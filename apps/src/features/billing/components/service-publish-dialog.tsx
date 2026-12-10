import * as React from 'react';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { DialogButtons, WriteProblem } from '@/components/ui/form';
import { useTranslate } from '@/lib/i18n/instance';

import {
  type PolicySeries,
  type PolicyVersion,
  type Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

import { PublishEffect } from './publish-effect';

/** Applies a draft price from its start month on. */
export const PublishDialog = ({
  propertyId,
  service,
  series,
  version,
  close,
}: {
  propertyId: string;
  service: Service;
  series: PolicySeries;
  version: PolicyVersion;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const outcome = await command.exec(() =>
      servicesApi.publish(propertyId, service.id, version.id, version.version),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:applyPrice')}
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
          <PublishEffect
            service={service}
            series={series}
            month={version.startMonth}
            method={version.method}
            amount={version.unitPrice ?? version.fixedAmount}
          />
          <WriteProblem
            title={t('billing:priceNotApplied')}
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
            {t('billing:applyPrice')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
