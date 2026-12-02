import * as React from 'react';

import { Button } from '@/components/ui/button';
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

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  DialogButtons,
} from './billing-fields';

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
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = versionCancelSchema.safeParse({
      reason,
      version: version.version,
    });

    if (!parsed.success) {
      setProblem(fieldIssues<'reason'>(parsed.error, t).reason);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() =>
      servicesApi.cancel(propertyId, service.id, version.id, parsed.data),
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
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:reason')}
            error={problem ?? command.error?.fieldErrors.Reason?.[0]}
          >
            <Input
              maxLength={500}
              value={reason}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:priceNotCancelled')}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:cancelPrice')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
