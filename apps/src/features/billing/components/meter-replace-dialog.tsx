import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import { metersApi } from '../api/billing';
import { meterReplaceSchema, type Meter } from '../api/meter-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  meterStatusLabel,
  meterStatusTone,
  readingUnit,
} from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  serverError,
  pascal,
} from './billing-fields';

type ReplaceField =
  | 'code'
  | 'replacementDate'
  | 'finalReadingValue'
  | 'initialReadingValue'
  | 'reason'
  | 'serial'
  | 'note';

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
  const [date, setDate] = React.useState(businessToday());
  const [finalValue, setFinalValue] = React.useState('');
  const [code, setCode] = React.useState('');
  const [serial, setSerial] = React.useState('');
  const [initialValue, setInitialValue] = React.useState('0');
  const [note, setNote] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<ReplaceField, string>>
  >({});

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      code,
      replacementDate: date,
      finalReadingValue: finalValue,
      initialReadingValue: initialValue,
      reason,
      version: meter.version,
      serial,
      note,
    };
    const parsed = meterReplaceSchema.safeParse(input);
    const below =
      parsed.success &&
      latest &&
      BigInt(parsed.data.finalReadingValue) < BigInt(latest.value);

    if (!parsed.success || below) {
      setErrors({
        ...(parsed.success ? {} : fieldIssues<ReplaceField>(parsed.error, t)),
        ...(below
          ? {
              finalReadingValue: t('billing:readingBelowLatest', {
                value: format.reading(latest.value),
              }),
            }
          : {}),
      });

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      metersApi.replace(propertyId, meter.id, input),
    );
    if (outcome?.result) replaced(outcome.result.id);
  };

  const error = command.error;
  const field = (name: ReplaceField) =>
    errors[name] ?? serverError(error, pascal(name));

  return (
    <FormDialog
      title={t('billing:replaceMeter')}
      description={t('billing:replaceMeterHelp', { code: meter.code })}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <DatePicker
            label={t('billing:replacedOn')}
            name="replacementDate"
            value={date}
            max={businessToday()}
            timeZone="Asia/Ho_Chi_Minh"
            error={field('replacementDate')}
            onValueChange={setDate}
          />
          <div className="grid gap-form sm:grid-cols-2">
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:oldMeter', { code: meter.code })}
              </legend>
              <Labelled
                label={t('billing:finalReadingIn', { unit })}
                hint={
                  latest
                    ? t('billing:latestReadingWas', {
                        value: format.reading(latest.value),
                        unit,
                      })
                    : undefined
                }
                error={field('finalReadingValue')}
              >
                <Input
                  inputMode="numeric"
                  maxLength={18}
                  value={finalValue}
                  onChange={(event) => setFinalValue(event.target.value)}
                />
              </Labelled>
            </fieldset>
            <fieldset className="space-y-form rounded-card border p-3">
              <legend className="px-1 text-body font-medium">
                {t('billing:newMeter')}
              </legend>
              <Labelled
                label={t('billing:meterCode')}
                error={
                  field('code') ??
                  (error?.kind === 'duplicate-conflict'
                    ? t('billing:meterCodeOrSerialTaken')
                    : undefined)
                }
              >
                <Input
                  maxLength={32}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </Labelled>
              <Labelled
                label={t('billing:serialOptional')}
                error={field('serial')}
              >
                <Input
                  maxLength={64}
                  value={serial}
                  onChange={(event) => setSerial(event.target.value)}
                />
              </Labelled>
              <Labelled
                label={t('billing:initialReadingIn', { unit })}
                error={field('initialReadingValue')}
              >
                <Input
                  inputMode="numeric"
                  maxLength={18}
                  value={initialValue}
                  onChange={(event) => setInitialValue(event.target.value)}
                />
              </Labelled>
            </fieldset>
          </div>
          <Labelled label={t('billing:noteOfNewMeter')} error={field('note')}>
            <Textarea
              maxLength={500}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Labelled>
          <Labelled label={t('billing:reason')} error={field('reason')}>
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
            {t('billing:replaceMeter')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
