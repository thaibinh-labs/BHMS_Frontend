import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import { meterReplaceSchema, type Meter } from '../api/meter-contracts';
import { metersApi } from '../api/meters';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  meterStatusLabel,
  meterStatusTone,
  readingUnit,
} from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import { WriteProblem } from './billing-fields';
import {
  BillingControl,
  BillingField,
  BillingForm,
  useBillingForm,
} from './billing-form';

type ReplaceValues = {
  code: string;
  replacementDate: string;
  finalReadingValue: string;
  initialReadingValue: string;
  reason: string;
  version: number;
  serial: string;
  note: string;
};

/**
 * Replaces a broken Meter. The old Meter's last reading and the new Meter's first one sit
 * side by side, so the two indexes are never joined into one.
 */
export const ReplaceMeterDialog = ({
  propertyId,
  meter,
  latest,
  close,
  replaced,
}: {
  propertyId: string;
  meter: Meter;
  /** The old Meter's latest official reading, the floor of its final one. */
  latest?: { value: string; readingDate: string };
  close: () => void;
  replaced: (newMeterId: string) => void;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const command = useBillingWriteCommand(propertyId);
  const unit = readingUnit(meter.utility);
  const form = useBillingForm({
    schema: meterReplaceSchema,
    defaultValues: {
      code: '',
      replacementDate: businessToday(),
      finalReadingValue: '',
      initialReadingValue: '0',
      reason: '',
      version: meter.version,
      serial: '',
      note: '',
    },
    error: command.error,
    serverFields: {
      Code: 'code',
      ReplacementDate: 'replacementDate',
      FinalReadingValue: 'finalReadingValue',
      InitialReadingValue: 'initialReadingValue',
      Reason: 'reason',
      Serial: 'serial',
      Note: 'note',
    },
    duplicate: { path: 'code', message: t('billing:meterCodeOrSerialTaken') },
  });

  const submit = async (input: ReplaceValues) => {
    // The floor is the latest official reading, which the schema does not know.
    if (latest && BigInt(input.finalReadingValue) < BigInt(latest.value)) {
      form.setError('finalReadingValue', {
        message: t('billing:readingBelowLatest', {
          value: format.reading(latest.value),
        }),
      });

      return;
    }

    const outcome = await command.exec(() =>
      metersApi.replace(propertyId, meter.id, input),
    );
    if (outcome?.result) replaced(outcome.result.id);
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('billing:replaceMeter')}
      description={t('billing:replaceMeterHelp', { code: meter.code })}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <BillingControl name="replacementDate">
            {(field, error) => (
              <DatePicker
                label={t('billing:replacedOn')}
                name={field.name}
                value={field.value}
                max={businessToday()}
                timeZone="Asia/Ho_Chi_Minh"
                error={error}
                onValueChange={field.onChange}
              />
            )}
          </BillingControl>
          <div className="grid gap-form sm:grid-cols-2">
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:oldMeter', { code: meter.code })}
              </legend>
              <BillingField
                name="finalReadingValue"
                label={t('billing:finalReadingIn', { unit })}
                hint={
                  latest
                    ? t('billing:latestReadingWas', {
                        value: format.reading(latest.value),
                        unit,
                      })
                    : undefined
                }
              >
                {(field) => (
                  <Input inputMode="numeric" maxLength={18} {...field} />
                )}
              </BillingField>
            </fieldset>
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:newMeter')}
              </legend>
              <BillingField name="code" label={t('billing:meterCode')}>
                {(field) => <Input maxLength={32} {...field} />}
              </BillingField>
              <BillingField name="serial" label={t('billing:serialOptional')}>
                {(field) => <Input maxLength={64} {...field} />}
              </BillingField>
              <BillingField
                name="initialReadingValue"
                label={t('billing:initialReadingIn', { unit })}
              >
                {(field) => (
                  <Input inputMode="numeric" maxLength={18} {...field} />
                )}
              </BillingField>
            </fieldset>
          </div>
          <BillingField name="note" label={t('billing:noteOfNewMeter')}>
            {(field) => <Textarea maxLength={500} rows={2} {...field} />}
          </BillingField>
          <BillingField name="reason" label={t('billing:reason')}>
            {(field) => <Input maxLength={500} {...field} />}
          </BillingField>
          <ImpactNote
            changes={[
              {
                subject: meter.code,
                from: {
                  label: meterStatusLabel('active', t),
                  tone: meterStatusTone('active'),
                },
                to: { label: meterStatusLabel('replaced', t) },
              },
            ]}
            notices={[t('billing:replaceEffect')]}
          />
          <WriteProblem
            title={t('billing:meterNotReplaced')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={[
              'Code',
              'ReplacementDate',
              'FinalReadingValue',
              'InitialReadingValue',
              'Reason',
              'Serial',
              'Note',
            ]}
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
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('billing:replaceMeter')}
          </Button>
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};
