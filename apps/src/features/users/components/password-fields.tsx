import { PasswordField } from '@/components/ui/form/password-field';
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { FormErrors } from './user-form';

const variants = (t: Translate = translate) =>
  ({
    initial: {
      passwordLabel: t('users:initialPassword'),
      passwordName: 'credentials.initialPassword',
      confirmationLabel: t('users:confirmPassword'),
      confirmationName: 'confirmation',
      required: true,
    },
    new: {
      passwordLabel: t('users:newPassword'),
      passwordName: 'newPassword',
      confirmationLabel: t('users:confirmNewPassword'),
      confirmationName: 'confirmation',
      required: false,
    },
  }) as const;

/** Creation and password commands share presentation while retaining their own policy. */
export const PasswordFields = ({
  variant = 'new',
  password,
  confirmation,
  errors,
  onPasswordChange,
  onConfirmationChange,
}: {
  variant?: keyof ReturnType<typeof variants>;
  password: string;
  confirmation: string;
  errors: FormErrors;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
}) => {
  const t = useTranslate();

  const fields = variants(t)[variant];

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
