import { ReasonDialog } from '@/components/ui/form';
import { monthLabel } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import {
  versionCancelSchema,
  type PolicyVersion,
  type Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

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

  const submit = async (input: { reason: string; version: number }) => {
    const outcome = await command.exec(() =>
      servicesApi.cancel(propertyId, service.id, version.id, input),
    );
    if (outcome?.result) close();
  };

  return (
    <ReasonDialog
      title={t('billing:cancelPrice')}
      description={t('billing:cancelPriceHelp', {
        month: monthLabel(version.startMonth),
      })}
      reasonLabel={t('billing:reason')}
      submitLabel={t('billing:cancelPrice')}
      problemTitle={t('billing:priceNotCancelled')}
      schema={versionCancelSchema}
      defaultValues={{ reason: '', version: version.version }}
      command={command}
      onSubmit={submit}
      close={close}
    />
  );
};
