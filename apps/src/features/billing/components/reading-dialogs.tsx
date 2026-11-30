import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import { periodsApi } from '../api/billing';
import {
  readingCorrectSchema,
  type Period,
  type SheetRow,
} from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { readingUnit, utilityLabel } from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import { Labelled, WriteProblem } from './billing-fields';

type Field = 'readingDate' | 'value' | 'reason';

/**
 * Corrects a periodic reading of an open period. A new reading replaces it; the old one
 * stays as corrected, so the history shows what changed and why.
 */
export const CorrectReadingDialog = ({
  propertyId,
  period,
  row,
  close,
}: {
  propertyId: string;
  period: Period;
  row: SheetRow;
  close: () => void;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const command = useBillingWriteCommand(propertyId);
  const today = businessToday();
  const unit = readingUnit(row.utility);
  const [date, setDate] = React.useState(row.readingDate ?? today);
  const [value, setValue] = React.useState(row.value ?? '');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>(
    {},
  );

  const typed = /^\d+$/.test(value.trim()) ? value.trim() : undefined;
  const used = (reading: string | null | undefined) =>
    reading && row.previousValue !== null
      ? `${format.reading(String(BigInt(reading) - BigInt(row.previousValue)))} ${unit}`
      : '—';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { readingDate: date, value, reason };
    const parsed = readingCorrectSchema.safeParse(input);
    const next: Partial<Record<Field, string>> = {};
    if (!parsed.success)
      for (const issue of parsed.error.issues)
        next[issue.path?.[0] as Field] ??= formatValidationIssue(issue, t);
    if (date < period.readingWindowStart || date > period.readingWindowEnd)
      next.readingDate = t('billing:dateOutsideWindow', {
        from: format.date(period.readingWindowStart),
        to: format.date(period.readingWindowEnd),
      });
    if (
      typed &&
      row.previousValue !== null &&
      BigInt(typed) < BigInt(row.previousValue)
    )
      next.value = t('billing:readingBelowPrevious', {
        value: format.reading(row.previousValue),
      });
    setErrors(next);
    if (Object.keys(next).length || !row.readingId) return;

    const outcome = await command.exec(() =>
      periodsApi.correct(propertyId, row.readingId!, input),
    );
    if (outcome?.result) close();
  };

  const server = (name: string) => command.error?.fieldErrors[name]?.[0];

  return (
    <FormDialog
      title={t('billing:correctReading')}
      description={t('billing:correctReadingHelp', {
        meter: row.meterCode,
        room: row.roomCode,
        utility: utilityLabel(row.utility, t),
      })}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <div className="grid gap-form sm:grid-cols-2">
            <DatePicker
              label={t('billing:readingDate')}
              name="readingDate"
              value={date}
              max={
                today < period.readingWindowEnd
                  ? today
                  : period.readingWindowEnd
              }
              timeZone="Asia/Ho_Chi_Minh"
              error={errors.readingDate ?? server('ReadingDate')}
              onValueChange={setDate}
            />
            <Labelled
              label={t('billing:newReadingIn', { unit })}
              hint={
                row.previousValue === null
                  ? undefined
                  : t('billing:previousReadingWas', {
                      value: format.reading(row.previousValue),
                      unit,
                    })
              }
              error={errors.value ?? server('Value')}
            >
              <Input
                inputMode="numeric"
                maxLength={18}
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
            </Labelled>
          </div>
          <Labelled
            label={t('billing:reason')}
            error={errors.reason ?? server('Reason')}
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
                subject: t('billing:consumption'),
                from: { label: used(row.value) },
                to: { label: used(typed) },
              },
            ]}
            notices={[t('billing:correctReadingEffect')]}
          />
          <WriteProblem
            title={t('billing:readingNotCorrected')}
            error={command.error}
            fields={['ReadingDate', 'Value', 'Reason']}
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
            {t('billing:correctReading')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
