import { useState } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createApiError, type ApiError } from '@/lib/api-error';
import { screen, userEvent, view } from '@/testing/test-utils';

import { DialogForm, useDialogForm } from '../dialog-form';
import { DialogField, MonthStepper } from '../form-fields';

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
  const form = useDialogForm({
    schema,
    defaultValues: { code: '', note: '' },
    error,
    serverFields: { Note: 'note' },
    duplicate: { path: 'code', message: 'Code taken' },
  });

  return (
    <DialogForm form={form} onSubmit={onSubmit}>
      <DialogField name="code" label="Code">
        {(field) => <Input {...field} />}
      </DialogField>
      <DialogField name="note" label="Note">
        {(field) => <Input {...field} />}
      </DialogField>
      <Button type="submit">Save</Button>
    </DialogForm>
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

test('the month stepper moves one month at a time inside its bounds', async () => {
  const Stepper = () => {
    const [month, setMonth] = useState('2026-12');

    return (
      <MonthStepper
        label="Tháng"
        value={month}
        min="2026-11"
        max="2027-01"
        onChange={setMonth}
      />
    );
  };

  view(<Stepper />);
  const user = userEvent.setup();
  const month = screen.getByRole('group', { name: 'Tháng' });

  expect(month).toHaveTextContent('12/2026');
  await user.click(screen.getByRole('button', { name: 'Tháng sau' }));
  expect(month).toHaveTextContent('01/2027');
  expect(screen.getByRole('button', { name: 'Tháng sau' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Tháng trước' }));
  await user.click(screen.getByRole('button', { name: 'Tháng trước' }));
  expect(month).toHaveTextContent('11/2026');
  expect(screen.getByRole('button', { name: 'Tháng trước' })).toBeDisabled();
});
