import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import {
  assignmentSetSchema,
  type AssignmentChoice,
  type ResolvedService,
} from '../api/contract-service-contracts';
import { contractServicesApi } from '../api/contract-services';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { timingLabel } from '../lib/billing-labels';

import {
  ChoiceSelect,
  Labelled,
  fieldIssues,
  MonthSelect,
  WriteProblem,
} from './billing-fields';

type Choice = `series:${string}` | 'not_applicable' | 'default';

/** What the Contract has now, so the dialog opens on it. */
const currentChoice = (service: ResolvedService): Choice =>
  service.source === 'default'
    ? 'default'
    : service.seriesId
      ? `series:${service.seriesId}`
      : 'not_applicable';

export const ChangeDialog = ({
  propertyId,
  contractId,
  service,
  month,
  close,
}: {
  propertyId: string;
  contractId: string;
  service: ResolvedService;
  month: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const command = useBillingWriteCommand(propertyId);
  const [startMonth, setStartMonth] = React.useState(month);
  const current = currentChoice(service);
  const [choice, setChoice] = React.useState<Choice>(current);
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<'reason' | 'startMonth', string>>
  >({});
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const series =
    services.data?.find((item) => item.id === service.serviceId)?.series ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    // Nothing to record when the Contract already has this from this month.
    if (choice === current && startMonth === month) {
      close();

      return;
    }

    const kind: AssignmentChoice = choice.startsWith('series:')
      ? 'series'
      : (choice as AssignmentChoice);
    const input = {
      serviceId: service.serviceId,
      startMonth,
      choice: kind,
      reason,
      seriesId: kind === 'series' ? choice.slice('series:'.length) : null,
    };
    const parsed = assignmentSetSchema.safeParse(input);

    if (!parsed.success) {
      setErrors(fieldIssues<'reason' | 'startMonth'>(parsed.error, t));

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      contractServicesApi.assign(propertyId, contractId, input),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:changeServiceOf', { service: service.serviceName })}
      description={t('billing:changeServiceHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <MonthSelect
            label={t('billing:fromMonth')}
            value={startMonth}
            around={month}
            onChange={setStartMonth}
            error={
              errors.startMonth ?? command.error?.fieldErrors.StartMonth?.[0]
            }
          />
          <ChoiceSelect
            label={t('billing:chargeWith')}
            value={choice}
            onChange={setChoice}
            options={[
              // The default series is reached through "back to the default", which also
              // follows a later change of default; pinning it here would not.
              ...series
                .filter(
                  (item) => !item.isDefault || `series:${item.id}` === current,
                )
                .map((item) => ({
                  value: `series:${item.id}` as Choice,
                  label: item.name,
                  help: timingLabel(item.timing, t),
                })),
              {
                value: 'not_applicable' as Choice,
                label: t('billing:doNotCharge'),
                help: t('billing:doNotChargeHelp'),
              },
              {
                value: 'default' as Choice,
                label: t('billing:followDefault', {
                  series: series.find((item) => item.isDefault)?.name ?? '',
                }),
                help: t('billing:backToDefaultHelp'),
              },
            ]}
          />
          <Labelled
            label={t('billing:reason')}
            error={errors.reason ?? command.error?.fieldErrors.Reason?.[0]}
          >
            <Input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['StartMonth', 'Reason', 'Choice', 'SeriesId']}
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
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
