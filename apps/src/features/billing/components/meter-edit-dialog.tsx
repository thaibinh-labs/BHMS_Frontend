import * as React from 'react';

import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useTranslate } from '@/lib/i18n/instance';

import { metersApi } from '../api/billing';
import { meterUpdateSchema, type Meter } from '../api/meter-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  serverError,
} from './billing-fields';

/** Code, serial and note; the Room and utility never change. */
export const EditMeterDialog = ({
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
  const [code, setCode] = React.useState(meter.code);
  const [serial, setSerial] = React.useState(meter.serial ?? '');
  const [note, setNote] = React.useState(meter.note ?? '');
  const [errors, setErrors] = React.useState<
    Partial<Record<'code' | 'serial' | 'note', string>>
  >({});
  const unchanged =
    code.trim() === meter.code &&
    serial.trim() === (meter.serial ?? '') &&
    note.trim() === (meter.note ?? '');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = { code, serial, note, version: meter.version };
    const parsed = meterUpdateSchema.safeParse(input);

    if (!parsed.success) {
      setErrors(fieldIssues(parsed.error, t));

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      metersApi.update(propertyId, meter.id, input),
    );
    if (outcome?.result) close();
  };

  const error = command.error;

  return (
    <FormDialog
      title={t('billing:editMeter')}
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
            label={t('billing:meterCode')}
            error={
              errors.code ??
              serverError(error, 'Code') ??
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
            error={errors.serial ?? serverError(error, 'Serial')}
          >
            <Input
              maxLength={64}
              value={serial}
              onChange={(event) => setSerial(event.target.value)}
            />
          </Labelled>
          <Labelled
            label={t('billing:noteOptional')}
            error={errors.note ?? serverError(error, 'Note')}
          >
            <Textarea
              maxLength={500}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={error?.kind === 'duplicate-conflict' ? undefined : error}
            fields={['Code', 'Serial', 'Note']}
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
            disabled={command.busy || command.forbidden || unchanged}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
