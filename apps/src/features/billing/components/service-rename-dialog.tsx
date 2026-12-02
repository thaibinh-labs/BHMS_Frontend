import * as React from 'react';

import { Button } from '@/components/ui/button';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import { serviceRenameSchema } from '../api/service-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';

import {
  fieldIssues,
  Labelled,
  WriteProblem,
  DialogButtons,
} from './billing-fields';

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
  const [name, setName] = React.useState(current);
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = serviceRenameSchema.safeParse({ name, version });

    if (!parsed.success) {
      setProblem(fieldIssues<'name'>(parsed.error, t).name);

      return;
    }

    setProblem(undefined);
    const outcome = await command.exec(() => save(parsed.data));
    if (outcome?.result) close();
  };

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="sm">
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <Labelled
            label={t('billing:name')}
            error={problem ?? command.error?.fieldErrors.Name?.[0]}
          >
            <Input
              maxLength={100}
              value={name}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['Name']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || name === current}
          >
            {t('common:save')}
          </Button>
        </DialogButtons>
      </form>
    </FormDialog>
  );
};
