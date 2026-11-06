import { useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
} from '@/components/ui/dialog';
import { PasswordField } from '@/components/ui/form/password-field';
import { notify, notifyApiError } from '@/components/ui/notifications';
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
      notifyApiError(cause, {
        actorId: actor?.id,
        resource: 'users:own-password',
      });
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
      title="Đổi mật khẩu"
      description="Bạn cần đăng nhập lại sau khi đổi mật khẩu."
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
              confirmation: 'Mật khẩu xác nhận không khớp.',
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
                title: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.',
                resource: 'users:own-password',
              });
              navigate('/login?passwordChanged=1', { replace: true });
            };

            if (guard) guard.approved(finish);
            else finish();
          }
        }}
      >
        <FormDialogBody>
          {loading && <p role="status">Đang xác thực tài khoản…</p>}

          {loadFailed && (
            <Button type="button" variant="outline" onClick={() => void load()}>
              Thử lại
            </Button>
          )}
          <fieldset
            className="grid gap-4 border-0 p-0"
            disabled={loading || !version || command.busy || command.blocked}
          >
            <PasswordField
              label="Mật khẩu hiện tại"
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
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={requestClose}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            icon={<KeyRound aria-hidden="true" className="size-4" />}
            className="h-auto min-h-touch max-w-full whitespace-normal"
            isLoading={command.busy}
            disabled={loading || !version || command.busy || command.blocked}
          >
            Xác nhận đổi mật khẩu
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
