import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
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

import { ChoiceSelect, MonthSelect, WriteProblem } from './billing-fields';
import {
  BillingControl,
  BillingField,
  BillingForm,
  useBillingForm,
} from './billing-form';

type Choice = `series:${string}` | 'not_applicable' | 'default';

/** What the Contract has now, so the dialog opens on it. */
const currentChoice = (service: ResolvedService): Choice =>
  service.source === 'default'
    ? 'default'
    : service.seriesId
      ? `series:${service.seriesId}`
      : 'not_applicable';

type ChangeValues = {
  serviceId: string;
  startMonth: string;
  choice: AssignmentChoice;
  seriesId: string | null;
  reason: string;
};

const choiceKind = (choice: Choice): AssignmentChoice =>
  choice.startsWith('series:') ? 'series' : (choice as AssignmentChoice);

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
  const current = currentChoice(service);
  const form = useBillingForm<ChangeValues>({
    schema: assignmentSetSchema,
    defaultValues: {
      serviceId: service.serviceId,
      startMonth: month,
      choice: choiceKind(current),
      seriesId: current.startsWith('series:')
        ? current.slice('series:'.length)
        : null,
      reason: '',
    },
    error: command.error,
    serverFields: { StartMonth: 'startMonth', Reason: 'reason' },
  });
  const values = form.watch();
  const choice: Choice =
    values.choice === 'series' ? `series:${values.seriesId}` : values.choice;
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const series =
    services.data?.find((item) => item.id === service.serviceId)?.series ?? [];

  const pick = (next: Choice) => {
    form.setValue('choice', choiceKind(next));
    form.setValue(
      'seriesId',
      next.startsWith('series:') ? next.slice('series:'.length) : null,
    );
  };

  const submit = async (input: ChangeValues) => {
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
      <BillingForm
        form={form}
        onSubmit={submit}
        // Nothing to record when the Contract already has this from this month.
        skip={{
          when: choice === current && values.startMonth === month,
          run: close,
        }}
      >
        <FormDialogBody>
          <BillingControl name="startMonth">
            {(field, error) => (
              <MonthSelect
                label={t('billing:fromMonth')}
                value={field.value}
                around={month}
                onChange={field.onChange}
                error={error}
              />
            )}
          </BillingControl>
          <ChoiceSelect
            label={t('billing:chargeWith')}
            value={choice}
            onChange={pick}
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
          <BillingField name="reason" label={t('billing:reason')}>
            {(field) => <Input maxLength={500} {...field} />}
          </BillingField>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['StartMonth', 'Reason', 'Choice', 'SeriesId']}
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
            disabled={command.busy || command.forbidden}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};
