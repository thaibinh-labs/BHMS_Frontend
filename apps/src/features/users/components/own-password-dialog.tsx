import { useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify, notifyApiError } from '@/components/ui/notifications';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { changeOwnPasswordSchema, usersApi } from '../api/users';

import { UserField, useUserCommand, validateInput } from './user-form';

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
    const discard = () => {
      clearSecrets();
      close();
    };
    if ((current || password || confirmation) && guard)
      guard.requestAction(discard, { afterDialogClose: true });
    else discard();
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
  const reloadExplicitly = () => {
    const reload = () => {
      clearSecrets();
      void load();
    };
    if (guard) guard.requestAction(reload);
    else reload();
  };
  React.useEffect(() => {
    void load(); /* Initial explicit snapshot, never auto-replace on a conflict. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent
        closeDisabled={command.busy}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          requestClose();
        }}
        onCloseAutoFocus={(event) => {
          if (restoreFocus) {
            event.preventDefault();
            window.requestAnimationFrame(restoreFocus);
          }
        }}
        onEscapeKeyDown={(event) => {
          if (command.busy) event.preventDefault();
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Đổi mật khẩu</DialogTitle>
          <DialogDescription>
            Thay đổi sẽ thu hồi phiên đăng nhập và bỏ các bản nháp chưa lưu. Bạn
            cần đăng nhập lại sau khi hoàn tất.
          </DialogDescription>
        </DialogHeader>
        <form
          aria-busy={command.busy}
          noValidate
          className="space-y-4"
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
          {loading && <p role="status">Đang xác thực tài khoản…</p>}
          {command.blocked && (
            <p role="status">
              Cần xác thực lại dữ liệu và quyền truy cập hoặc chờ hết thời gian
              giới hạn trước khi tiếp tục.
            </p>
          )}
          {loadFailed && (
            <Button type="button" variant="outline" onClick={() => void load()}>
              Thử lại
            </Button>
          )}
          <fieldset
            className="grid gap-4 border-0 p-0"
            disabled={loading || !version || command.busy || command.blocked}
          >
            <UserField
              label="Mật khẩu hiện tại"
              name="currentPassword"
              errors={command.errors}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
            <UserField
              label="Mật khẩu mới"
              name="newPassword"
              errors={command.errors}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <UserField
              label="Xác nhận mật khẩu mới"
              name="confirmation"
              errors={command.errors}
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </fieldset>
          <DialogFooter className="flex-wrap">
            {command.error && command.error.kind !== 'forbidden' && (
              <Button
                type="button"
                variant="outline"
                onClick={reloadExplicitly}
                disabled={command.busy}
              >
                Tải lại dữ liệu
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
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
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
