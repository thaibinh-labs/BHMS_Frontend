import { PageSection } from '@/components/layouts';
import { InputField } from '@/components/ui/form/input-field';
import { useTranslate } from '@/lib/i18n/instance';

import type { useUserCreateDraft } from '../hooks/use-user-create-draft';

import { PasswordFields } from './password-fields';

export const UserCreateAccount = ({
  draft,
}: {
  draft: ReturnType<typeof useUserCreateDraft>;
}) => {
  const t = useTranslate();

  return (
    <div className="space-y-8">
      <PageSection
        title={t('users:accountInformation')}
        description={t('users:allFieldsAreRequired')}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            label={t('users:loginEmail')}
            name="profile.loginIdentifier"
            type="email"
            autoComplete="off"
            required
            maxLength={256}
            value={draft.account.login}
            error={draft.errors['profile.loginIdentifier']}
            onChange={(event) =>
              draft.updateAccount('login', event.target.value)
            }
          />
          <InputField
            label={t('common:displayName')}
            name="profile.displayName"
            autoComplete="off"
            required
            maxLength={200}
            value={draft.account.name}
            error={draft.errors['profile.displayName']}
            onChange={(event) =>
              draft.updateAccount('name', event.target.value)
            }
          />
        </div>
      </PageSection>
      <PageSection className="border-t pt-6" title={t('users:signInPassword')}>
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordFields
            variant="initial"
            password={draft.account.password}
            confirmation={draft.account.confirmation}
            errors={draft.errors}
            onPasswordChange={(value) => draft.updateAccount('password', value)}
            onConfirmationChange={(value) =>
              draft.updateAccount('confirmation', value)
            }
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {t('users:passwordPolicyIsCheckedWhenCreatingTheAccount')}
        </p>
      </PageSection>
    </div>
  );
};
