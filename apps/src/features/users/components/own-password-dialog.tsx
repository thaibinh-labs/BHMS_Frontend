import { useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
} from '@/components/ui/dialog';
import { PasswordField } from '@/components/ui/form/password-field';
import { notify, notifyApiError } from '@/components/ui/notifications';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { changeOwnPasswordSchema, usersApi } from '../api/users';

import { PasswordFields } from './password-fields';
import { useUserCommand, validateInput } from './user-form';

export const OwnPasswordDialog = ({
  close,
  restoreFocus,
}: {
  close: () => void;
  restoreFocus?: () => void;
}) => {
  const t = useTranslate();
  const { actor, revalidateActor, endLocalSession } = useSession();
  const command = useUserCommand('users:own-password');

  const [version, setVersion] = React.useState<string | null>(null);
  const [current, setCurrent] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [loadFailed, setLoadFailed] = React.useState(false);

  const client = useQueryClient();

  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  useDirtyForm(Boolean(current || password || confirmation), command.busy);

  const clearSecrets = () => {
    setCurrent('');
    setPassword('');
    setConfirmation('');
  };

  const requestClose = () => {
    if (command.busy) return;
    clearSecrets();
    command.clear();
    close();
  };

  const load = async () => {
    setLoading(true);
    setLoadFailed(false);

    try {
      const actor = await revalidateActor();
      setVersion(actor?.accessVersion ?? null);
      command.clear();
    } catch (cause) {
      setVersion(null);
      setLoadFailed(true);
      notifyApiError(
        cause,
        {
          actorId: actor?.id,
          resource: 'users:own-password',
        },
        t,
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    void load(); /* Initial explicit snapshot, never auto-replace on a conflict. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <FormDialog
      title={t('common:changePassword')}
      description={t('users:youMustSignInAgainAfterChangingYourPassword')}
      busy={command.busy}
      close={requestClose}
      restoreFocus={restoreFocus}
    >
      <form
        aria-busy={command.busy}
        noValidate
        className="flex min-h-0 flex-col"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!version || command.busy || command.blocked || loading) return;

          if (password !== confirmation) {
            command.setErrors({
              confirmation: t('users:passwordConfirmationDoesNotMatch'),
            });

            return;
          }

          const input = validateInput(
            changeOwnPasswordSchema,
            {
              accessVersion: version,
              currentPassword: current,
              newPassword: password,
            },
            command.setErrors,
            t,
          );
          if (!input) return;
          const result = await command.run(
            () => usersApi.changePassword(input),
            false,
          );
          clearSecrets();

          if (result) {
            await client.cancelQueries();
            client.clear();

            const finish = () => {
              close();
              endLocalSession('password-changed');
              // Session-independent feedback survives mandatory local session cleanup.
              notify({
                type: 'success',
                title: t('users:passwordChangedSignInAgain'),
                resource: 'users:own-password',
              });
              navigate('/login', { replace: true });
            };

            if (guard) guard.approved(finish);
            else finish();
          }
        }}
      >
        <FormDialogBody>
          {loading && <p role="status">{t('users:verifyingAccount')}</p>}

          {loadFailed && (
            <Button type="button" variant="outline" onClick={() => void load()}>
              {t('common:tryAgain')}
            </Button>
          )}
          <fieldset
            className="grid gap-4 border-0 p-0"
            disabled={loading || !version || command.busy || command.blocked}
          >
            <PasswordField
              label={t('users:currentPassword')}
              name="currentPassword"
              error={command.errors.currentPassword}
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
            <PasswordFields
              password={password}
              confirmation={confirmation}
              errors={command.errors}
              onPasswordChange={setPassword}
              onConfirmationChange={setConfirmation}
            />
          </fieldset>
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            icon={buttonIcons.cancel}
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={requestClose}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            icon={<KeyRound aria-hidden="true" className="size-4" />}
            className="h-auto min-h-touch max-w-full whitespace-normal"
            isLoading={command.busy}
            disabled={loading || !version || command.busy || command.blocked}
          >
            {t('users:confirmPasswordChange')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
