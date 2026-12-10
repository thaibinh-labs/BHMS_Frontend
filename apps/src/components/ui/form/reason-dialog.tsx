import type { FieldValues, Path } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import type { ApiError } from '@/lib/api-error';

import {
  DialogButtons,
  DialogForm,
  WriteProblem,
  useDialogForm,
} from './dialog-form';
import { DialogField } from './form-fields';

/**
 * A lifecycle step that asks only for its reason, such as cancelling or reversing. The
 * schema and the write stay with the feature; the dialog shows the reason and the outcome.
 */
export const ReasonDialog = <V extends FieldValues & { reason: string }>({
  title,
  description,
  reasonLabel,
  submitLabel,
  problemTitle,
  schema,
  defaultValues,
  command,
  onSubmit,
  close,
  maxLength = 500,
}: {
  title: string;
  description?: string;
  reasonLabel: string;
  submitLabel: string;
  /** Heading of a failure the reason field cannot show. */
  problemTitle: string;
  schema: z.ZodType;
  defaultValues: V;
  command: { busy: boolean; forbidden: boolean; error?: ApiError };
  onSubmit: (values: V) => void | Promise<void>;
  close: () => void;
  maxLength?: number;
}) => {
  const form = useDialogForm<V>({
    schema,
    defaultValues,
    error: command.error,
    serverFields: { Reason: 'reason' as Path<V> },
  });

  return (
    <FormDialog
      title={title}
      description={description}
      busy={command.busy}
      close={close}
      size="sm"
    >
      <DialogForm form={form} onSubmit={onSubmit}>
        <FormDialogBody>
          <DialogField name="reason" label={reasonLabel}>
            {(field) => <Input maxLength={maxLength} {...field} />}
          </DialogField>
          <WriteProblem
            title={problemTitle}
            error={command.error}
            fields={['Reason']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            tone="danger"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {submitLabel}
          </Button>
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};
