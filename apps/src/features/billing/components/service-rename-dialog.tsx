import { Button } from '@/components/ui/button';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  DialogField,
  DialogForm,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import { serviceRenameSchema } from '../api/service-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

/** Renames a service or one of its series; both take a name and the record's version. */
export const RenameDialog = ({
  propertyId,
  title,
  current,
  version,
  save,
  close,
}: {
  propertyId: string;
  title: string;
  current: string;
  version: number;
  save: (input: { name: string; version: number }) => Promise<unknown>;
  close: () => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const form = useDialogForm({
    schema: serviceRenameSchema,
    defaultValues: { name: current, version },
    error: command.error,
    serverFields: { Name: 'name' },
  });
  const unchanged = form.watch('name') === current;

  const submit = async (input: { name: string; version: number }) => {
    const outcome = await command.exec(() => save(input));
    if (outcome?.result) close();
  };

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <DialogForm form={form} onSubmit={submit}>
        <FormDialogBody>
          <DialogField name="name" label={t('billing:name')}>
            {(field) => <Input maxLength={100} {...field} />}
          </DialogField>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            action="save"
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || unchanged}
          />
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};
