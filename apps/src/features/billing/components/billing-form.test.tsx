import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createApiError, type ApiError } from '@/lib/api-error';
import { screen, userEvent, view } from '@/testing/test-utils';

import { BillingField, BillingForm, useBillingForm } from './billing-form';

const schema = z.object({
  code: z.string().trim().min(1, 'Code needed'),
  note: z.string(),
});

const Harness = ({
  error,
  onSubmit,
}: {
  error?: ApiError;
  onSubmit: (values: { code: string; note: string }) => void;
}) => {
  const form = useBillingForm({
    schema,
    defaultValues: { code: '', note: '' },
    error,
    serverFields: { Note: 'note' },
    duplicate: { path: 'code', message: 'Code taken' },
  });

  return (
    <BillingForm form={form} onSubmit={onSubmit}>
      <BillingField name="code" label="Code">
        {(field) => <Input {...field} />}
      </BillingField>
      <BillingField name="note" label="Note">
        {(field) => <Input {...field} />}
      </BillingField>
      <Button type="submit">Save</Button>
    </BillingForm>
  );
};

describe('the billing form kit', () => {
  test('an invalid submit sends nothing and shows the error on its field', async () => {
    const onSubmit = vi.fn();
    view(<Harness onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Code needed');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('a valid submit hands over the values as typed', async () => {
    const onSubmit = vi.fn();
    view(<Harness onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Code'), ' A1 ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({ code: ' A1 ', note: '' });
  });

  test('a server field error shows on the field the map names', () => {
    view(
      <Harness
        onSubmit={vi.fn()}
        error={createApiError('validation', {
          fieldErrors: { Note: ['Note too long'] },
        })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Note too long');
  });

  test('a duplicate conflict shows on the field chosen for it', () => {
    view(
      <Harness
        onSubmit={vi.fn()}
        error={createApiError('duplicate-conflict')}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Code taken');
  });
});
