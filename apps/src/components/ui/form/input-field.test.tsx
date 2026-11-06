import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';
import {
  focusInvalidField,
  handleSubmitWithFeedback,
} from '@/lib/form-feedback';

import { InputField } from './input-field';

test('keeps duplicate field names uniquely labelled and focuses the enabled editor', () => {
  render(
    <>
      <fieldset disabled>
        <InputField label="Inactive name" name="name" value="old" readOnly />
      </fieldset>
      <InputField
        label="Active name"
        name="name"
        value="draft"
        readOnly
        error="Required"
        description="Visible to users"
      />
    </>,
  );
  const inactive = screen.getByRole('textbox', { name: 'Inactive name' });
  const active = screen.getByRole('textbox', { name: 'Active name' });
  expect(active.id).not.toBe(inactive.id);
  expect(active).toHaveAccessibleDescription('Visible to users Required');
  focusInvalidField('name');
  expect(active).toHaveFocus();
});

test('registered adapter keeps invalid submission inline and focuses the input', async () => {
  const save = vi.fn();

  const Form = () => {
    const form = useForm({ defaultValues: { name: '' } });

    return (
      <form
        onSubmit={handleSubmitWithFeedback(form, save, { inlineOnly: true })}
      >
        <InputField
          label="Name"
          {...form.register('name', { required: 'Enter a name' })}
          error={form.formState.errors.name?.message}
        />
        <button type="submit">Save</button>
      </form>
    );
  };

  render(<Form />);
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  expect(
    screen.getByRole('textbox', { name: 'Name' }),
  ).toHaveAccessibleDescription('Enter a name');
  expect(save).not.toHaveBeenCalled();
  expect(useNotifications.getState().notifications).toHaveLength(0);
});
