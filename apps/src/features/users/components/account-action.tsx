import { CirclePause, CirclePlay, KeyRound } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  usersApi,
  userStatusSchema,
  resetUserPasswordSchema,
  type UserAccount,
} from '../api/users';

import { UserField, useUserCommand, validateInput } from './user-form';

export const AccountAction = ({
  account,
  action,
  close,
  committed,
  reload,
  active = true,
  onBusyChange,
  targetRevision,
  siblingBusy,
  restoreFocus,
}: {
  account: UserAccount;
  action: 'status' | 'password';
  close: () => void;
  committed: (next: UserAccount) => Promise<void>;
  reload: () => Promise<UserAccount | null>;
  active?: boolean;
  onBusyChange?: (busy: boolean) => void;
  targetRevision: string;
  siblingBusy: boolean;
  restoreFocus?: () => void;
}) => {
  const command = useUserCommand(`users:${account.id}:${action}`);
  React.useEffect(() => {
    onBusyChange?.(command.busy);
    return () => onBusyChange?.(false);
  }, [command.busy, onBusyChange]);
  const guard = useOptionalUnsavedChanges();
  const [reason, setReason] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [snapshot, setSnapshot] = React.useState(account);
  const stale = snapshot.accessVersion !== targetRevision;
  const blocked = command.blocked || stale || siblingBusy;
  const title =
    action === 'password'
      ? 'Đặt lại mật khẩu'
      : snapshot.isActive
        ? 'Ngưng tài khoản'
        : 'Kích hoạt lại';
  const clearSecrets = () => {
    setPassword('');
    setConfirmation('');
  };
  const requestClose = () => {
    if (command.busy) return;
    const discard = () => {
      clearSecrets();
      close();
    };
    if ((reason || password || confirmation || confirmed) && guard)
      guard.requestAction(discard, { afterDialogClose: true });
    else discard();
  };
  useDirtyForm(
    Boolean(reason || password || confirmation || confirmed),
    command.busy,
  );
  const reloadExplicitly = () => {
    const run = () =>
      void reload().then((next) => {
        if (next) {
          setSnapshot(next);
          command.clear();
          clearSecrets();
          setReason('');
          setConfirmed(false);
        }
      });
    if (guard) guard.requestAction(run);
    else run();
  };
  return (
    <Dialog
      open={active}
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent
        closeDisabled={command.busy}
        onCloseAutoFocus={(event) => {
          if (restoreFocus) {
            event.preventDefault();
            window.requestAnimationFrame(restoreFocus);
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          requestClose();
        }}
        onEscapeKeyDown={(event) => {
          if (command.busy) event.preventDefault();
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {snapshot.displayName} · {snapshot.id} ·{' '}
            {action === 'password'
              ? 'Phiên đăng nhập sẽ bị thu hồi. Mật khẩu mới không có thời hạn tạm thời; không gửi email.'
              : snapshot.isActive
                ? 'Phiên đăng nhập sẽ bị thu hồi. Phân quyền được giữ nguyên.'
                : 'Cần quyền truy cập hợp lệ; phân quyền đã gỡ sẽ không tự khôi phục.'}
          </DialogDescription>
        </DialogHeader>
        <form
          aria-busy={command.busy}
          noValidate
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!active || !confirmed || command.busy || blocked) return;
            if (action === 'password' && password !== confirmation) {
              command.setErrors({
                confirmation: 'Mật khẩu xác nhận không khớp.',
              });
              return;
            }
            const input = validateInput(
              action === 'password'
                ? resetUserPasswordSchema
                : userStatusSchema,
              {
                accessVersion: snapshot.accessVersion,
                reason,
                newPassword: password,
              },
              command.setErrors,
            );
            if (!input) return;
            const result = await command.run(() =>
              action === 'password'
                ? usersApi.resetPassword(snapshot.id, {
                    ...input,
                    newPassword: password,
                  })
                : snapshot.isActive
                  ? usersApi.deactivate(snapshot.id, input)
                  : usersApi.reactivate(snapshot.id, input),
            );
            clearSecrets();
            if (result) await committed(result.value);
          }}
        >
          {stale && (
            <p role="alert">
              Tài khoản đã thay đổi. Tải lại dữ liệu trước khi xác nhận.
            </p>
          )}
          {command.blocked && (
            <p role="status">
              Cần xác thực lại dữ liệu và quyền truy cập hoặc chờ hết thời gian
              giới hạn trước khi tiếp tục.
            </p>
          )}
          {siblingBusy && (
            <p role="status">Chờ thao tác khác hoàn tất trước khi tiếp tục.</p>
          )}
          {command.error?.kind === 'lifecycle-conflict' &&
            !snapshot.isActive && (
              <Button asChild variant="outline">
                <Link to={`/app/access/users/${snapshot.id}?scope=all`}>
                  Sửa quyền truy cập rồi quay lại tải mới
                </Link>
              </Button>
            )}
          <fieldset
            disabled={!active || command.busy || blocked}
            className="grid gap-4 border-0 p-0"
          >
            {action === 'password' && (
              <>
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
              </>
            )}
            <UserField
              label="Lý do"
              name="reason"
              errors={command.errors}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              Tôi xác nhận {title.toLocaleLowerCase('vi-VN')} cho tài khoản này.
            </label>
          </fieldset>
          <DialogFooter className="flex-wrap">
            {(stale ||
              (command.error && command.error.kind !== 'forbidden')) && (
              <Button
                type="button"
                variant="outline"
                onClick={reloadExplicitly}
                disabled={command.busy || siblingBusy}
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
              className="h-auto min-h-touch max-w-full whitespace-normal"
              variant={
                action === 'password' || snapshot.isActive
                  ? 'destructive'
                  : 'default'
              }
              icon={
                action === 'password' ? (
                  <KeyRound aria-hidden="true" className="size-4" />
                ) : snapshot.isActive ? (
                  <CirclePause aria-hidden="true" className="size-4" />
                ) : (
                  <CirclePlay aria-hidden="true" className="size-4" />
                )
              }
              isLoading={command.busy}
              disabled={!confirmed || command.busy || blocked}
            >
              {`Xác nhận ${title.toLocaleLowerCase('vi-VN')}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
