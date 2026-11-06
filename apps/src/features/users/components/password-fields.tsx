import { PasswordField } from '@/components/ui/form/password-field';

import type { FormErrors } from './user-form';

const variants = {
  initial: {
    passwordLabel: 'Mật khẩu ban đầu',
    passwordName: 'credentials.initialPassword',
    confirmationLabel: 'Xác nhận mật khẩu',
    confirmationName: 'confirmation',
    required: true,
  },
  new: {
    passwordLabel: 'Mật khẩu mới',
    passwordName: 'newPassword',
    confirmationLabel: 'Xác nhận mật khẩu mới',
    confirmationName: 'confirmation',
    required: false,
  },
} as const;

/** Creation and password commands share presentation while retaining their own policy. */
export const PasswordFields = ({
  variant = 'new',
  password,
  confirmation,
  errors,
  onPasswordChange,
  onConfirmationChange,
}: {
  variant?: keyof typeof variants;
  password: string;
  confirmation: string;
  errors: FormErrors;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
}) => {
  const fields = variants[variant];

  return (
    <>
      <PasswordField
        label={fields.passwordLabel}
        name={fields.passwordName}
        error={errors[fields.passwordName]}
        required={fields.required}
        autoComplete="new-password"
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
      />
      <PasswordField
        label={fields.confirmationLabel}
        name={fields.confirmationName}
        error={errors[fields.confirmationName]}
        required={fields.required}
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => onConfirmationChange(event.target.value)}
      />
    </>
  );
};
