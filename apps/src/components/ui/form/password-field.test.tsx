import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';

import { PasswordField } from './password-field';

test('visibility controls preserve the value and never submit the form', async () => {
  const submit = vi.fn((event) => event.preventDefault());
  render(
    <form onSubmit={submit}>
      <PasswordField
        label="Mật khẩu"
        name="password"
        defaultValue="Synthetic-secret"
      />
    </form>,
  );
  const input = screen.getByLabelText('Mật khẩu', { exact: true });
  expect(input).toHaveAttribute('type', 'password');
  await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
  expect(input).toHaveAttribute('type', 'text');
  expect(input).toHaveValue('Synthetic-secret');
  expect(screen.getByRole('button', { name: 'Ẩn mật khẩu' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
  expect(input).toHaveAttribute('type', 'password');
  expect(submit).not.toHaveBeenCalled();
});

test('forwards form focus, associates errors and disables the visibility control', () => {
  const ref = createRef<HTMLInputElement>();
  render(
    <PasswordField
      ref={ref}
      label="Mật khẩu"
      name="password"
      error="Required"
      disabled
    />,
  );
  expect(ref.current).toBe(screen.getByLabelText('Mật khẩu', { exact: true }));
  expect(ref.current).toHaveAccessibleDescription('Required');
  expect(ref.current).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('button', { name: 'Hiện mật khẩu' })).toBeDisabled();
});
