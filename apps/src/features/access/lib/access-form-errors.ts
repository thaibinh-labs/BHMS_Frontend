import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import type { ApiError } from '@/lib/api-error';
import { normalizeFieldPath } from '@/lib/form-feedback';

export const applyServerErrors = <T extends FieldValues>(
  form: UseFormReturn<T>,
  error: ApiError,
) => {
  for (const [key, messages] of Object.entries(error.fieldErrors ?? {})) {
    const field = normalizeFieldPath(key);
    // Map only editable contract fields; arbitrary server paths cannot create form state.
    if (
      !Object.prototype.hasOwnProperty.call(
        form.getValues(),
        field.split('.')[0],
      )
    )
      continue;
    form.setError(field as Path<T>, {
      type: 'server',
      message: messages.join(' '),
    });
  }
};
