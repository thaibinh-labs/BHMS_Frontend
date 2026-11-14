import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { I18nextProvider } from 'react-i18next';
import { z } from 'zod';

import { LanguageSelector } from '@/components/language-selector';
import { InputField } from '@/components/ui/form/input-field';

import {
  useControlledErrors,
  describeValidationIssue,
} from './controlled-errors';
import { createAppI18n, useTranslate } from './instance';
import { localizedResolver, useLocalizedFormErrors } from './validation';

const chooseEnglish = async () => {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: /^Ngôn ngữ/ });
  await user.click(trigger);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /English/ }),
  );

  return trigger;
};

const schema = z.object({ name: z.string().min(1), email: z.string().min(1) });

const Controlled = () => {
  const t = useTranslate();

  const [value, setValue] = useState('');

  const { errors, setErrors } = useControlledErrors();

  return (
    <>
      <LanguageSelector />
      <InputField
        label={t('common:name')}
        name="name"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        error={errors.name}
      />
      <button
        onClick={() => {
          const result = schema.safeParse({ name: value, email: '' });
          if (!result.success)
            setErrors({
              name: describeValidationIssue(result.error.issues[0]),
              email: 'Server response snapshot',
            });
        }}
      >
        Validate
      </button>
      <p>{errors.email}</p>
    </>
  );
};

const HookForm = () => {
  const t = useTranslate();
  const form = useForm({
    defaultValues: { name: '', email: 'draft@example.test' },
    resolver: localizedResolver(schema, t),
  });
  useLocalizedFormErrors(form, schema);

  return (
    <>
      <LanguageSelector />
      <InputField
        label="Name"
        {...form.register('name')}
        error={form.formState.errors.name?.message}
      />
      <InputField
        label="Email"
        {...form.register('email')}
        error={form.formState.errors.email?.message}
      />
      <button
        onClick={() => {
          void form.trigger('name');
          form.setError('email', {
            type: 'server',
            message: 'Server response snapshot',
          });
        }}
      >
        Validate
      </button>
      <span>{form.formState.isDirty ? 'dirty' : 'clean'}</span>
    </>
  );
};

test('controlled feedback rewords without changing focus, drafts or server messages', async () => {
  const instance = createAppI18n('vi');
  render(
    <I18nextProvider i18n={instance}>
      <Controlled />
    </I18nextProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
  expect(
    await screen.findByText('Thông tin này là bắt buộc.'),
  ).toBeInTheDocument();
  const selector = await chooseEnglish();
  expect(
    await screen.findByText('This information is required.'),
  ).toBeInTheDocument();
  expect(selector).toHaveFocus();
  expect(screen.getByText('Server response snapshot')).toBeInTheDocument();
  expect(document.documentElement.lang).toBe('en');
});

test('RHF rewords only existing client errors and preserves dirty values and server errors', async () => {
  const instance = createAppI18n('vi');
  render(
    <I18nextProvider i18n={instance}>
      <HookForm />
    </I18nextProvider>,
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'edited@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
  expect(
    await screen.findByText('Thông tin này là bắt buộc.'),
  ).toBeInTheDocument();
  await chooseEnglish();
  await screen.findByText('This information is required.');
  expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue(
    'edited@example.test',
  );
  expect(screen.getByText('Server response snapshot')).toBeInTheDocument();
  expect(screen.getByText('dirty')).toBeInTheDocument();
});
