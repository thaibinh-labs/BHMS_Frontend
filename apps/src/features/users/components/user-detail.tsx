import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { QueryState } from '@/features/access/components/access-common';
import type { ApiError } from '@/lib/api-error';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorQueryKey } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  usersApi,
  updateUserProfileSchema,
  userStatusSchema,
  resetUserPasswordSchema,
  type UserAccount,
} from '../api/users';
import { usersListHref } from '../lib/user-navigation';

import { UserField, useUserCommand, validateInput } from './user-form';

const metadata = (value: string | null) => value ?? 'Không có dữ liệu';

export const UserDetail = ({ id }: { id: string }) => {
  const { actor } = useSession();
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'user-account', id),
    queryFn: ({ signal }) => usersApi.detail(id, signal),
    placeholderData: (previous) => (previous?.id === id ? previous : undefined),
  });
  return (
    <>
      {(!query.data ||
        [403, 404].includes((query.error as ApiError | null)?.status ?? 0)) && (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      )}
      {query.data &&
        ![403, 404].includes((query.error as ApiError | null)?.status ?? 0) && (
          <AccountEditor
            key={id}
            initial={query.data}
            reload={async () => {
              const result = await query.refetch();
              return result.isError ? null : result.data ?? null;
            }}
          />
        )}
    </>
  );
};

const AccountEditor = ({
  initial,
  reload,
}: {
  initial: UserAccount;
  reload: () => Promise<UserAccount | null>;
}) => {
  // Background reads never replace an in-progress draft or its expected revision.
  const [account, setAccount] = React.useState(initial);
  const [name, setName] = React.useState(initial.displayName);
  const [reason, setReason] = React.useState('');
  const [action, setAction] = React.useState<'status' | 'password' | null>(
    null,
  );
  const command = useUserCommand(`users:${initial.id}:profile`);
  const { actor, revalidateActor } = useSession();
  const client = useQueryClient();
  const guard = useOptionalUnsavedChanges();
  const { search } = useLocation();
  const changed = name.trim() !== account.displayName.trim();
  useDirtyForm(changed || Boolean(reason), command.busy);
  const feedback = useOperationFeedback({
    actorId: actor?.id,
    resource: `users:${account.id}`,
    refresh: () =>
      withQueryFeedbackOwner(
        client,
        (query) => query.queryKey[0] === 'actor',
        async () => {
          const results = await Promise.allSettled([
            invalidateQueriesAndWait(
              client,
              (query) => query.queryKey[0] === 'actor',
            ),
            revalidateActor(),
          ]);
          const failure = results.find(
            (result) => result.status === 'rejected',
          );
          if (failure?.status === 'rejected') throw failure.reason;
        },
      ),
  });
  const accept = (next: UserAccount) => {
    setAccount(next);
    setName(next.displayName);
    setReason('');
    command.clear();
  };
  const reloadExplicitly = () => {
    const run = () =>
      void reload().then((next) => {
        if (next) accept(next);
      });
    if (guard) guard.requestAction(run);
    else run();
  };
  const self = actor?.id === account.id;
  const accessHref = `/app/access/users/${account.id}?${new URLSearchParams({ scope: 'all' })}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="secondary">
          <Link to={usersListHref(search)}>Quay lại danh sách</Link>
        </Button>
        <StatusBadge
          label={account.isActive ? 'Hoạt động' : 'Ngưng hoạt động'}
          tone={account.isActive ? 'success' : 'secondary'}
        />
      </div>
      <form
        aria-label="Chỉnh sửa hồ sơ"
        className="space-y-4 rounded-card border bg-card p-card"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (
            !changed ||
            command.busy ||
            command.blocked ||
            feedback.refreshFailed
          )
            return;
          const input = validateInput(
            updateUserProfileSchema,
            { accessVersion: account.accessVersion, displayName: name, reason },
            command.setErrors,
          );
          if (!input) return;
          const result = await command.run(() =>
            usersApi.update(account.id, input),
          );
          if (result) {
            accept(result.value);
            await feedback.afterSave();
          }
        }}
      >
        <h2 className="text-section-title">Thông tin tài khoản</h2>
        {feedback.refreshFailed && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void feedback.recover()}
            disabled={feedback.isRecovering}
          >
            Xác thực lại dữ liệu
          </Button>
        )}
        <fieldset
          disabled={command.busy || command.blocked || feedback.refreshFailed}
          className="grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2"
        >
          <UserField
            name="loginIdentifier"
            label="Email đăng nhập"
            errors={{}}
            value={account.loginIdentifier}
            readOnly
          />
          <UserField
            name="displayName"
            label="Tên hiển thị"
            errors={command.errors}
            value={name}
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
          />
          <UserField
            name="reason"
            label="Lý do chỉnh sửa"
            errors={command.errors}
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
          />
        </fieldset>
        <p className="text-sm text-muted-foreground">
          Chỉnh sửa tên hiển thị không thu hồi phiên đăng nhập.
        </p>
        <Button
          type="submit"
          disabled={
            !changed ||
            command.busy ||
            command.blocked ||
            feedback.refreshFailed
          }
          aria-label={changed ? 'Lưu thông tin' : 'Không có thay đổi'}
        >
          {command.busy ? 'Đang lưu…' : 'Lưu thông tin'}
        </Button>
        {!changed && (
          <p className="text-xs text-muted-foreground">Không có thay đổi</p>
        )}
      </form>
      <section
        className="space-y-4 rounded-card border bg-card p-card"
        aria-labelledby="account-access"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="account-access" className="text-section-title">
            Tóm tắt quyền truy cập
          </h2>
          <Button asChild variant="outline">
            <Link to={accessHref}>Quản lý quyền</Link>
          </Button>
        </div>
        <p className="text-sm">
          {account.isGlobalOwner
            ? 'Owner toàn hệ thống'
            : `${account.assignments.length} khu trọ được phân quyền`}
        </p>
        {account.assignments.length > 0 && (
          <ul className="space-y-3 text-sm">
            {account.assignments.map((assignment) => (
              <li
                key={assignment.propertyId}
                className="space-y-1 break-all rounded-control bg-muted p-3"
              >
                <p>
                  Khu trọ: <code>{assignment.propertyId}</code>
                </p>
                <p>
                  Vai trò: <code>{assignment.roleId}</code>
                </p>
                <p>
                  Quyền bổ sung:{' '}
                  {assignment.extraCapabilities.join(', ') || 'Không có'}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted-foreground">
          Quyền được chỉnh sửa riêng trong Phân quyền.
        </p>
      </section>
      <section
        className="space-y-3 rounded-card border bg-card p-card"
        aria-labelledby="account-actions"
      >
        <h2 id="account-actions" className="text-section-title">
          Trạng thái và bảo mật
        </h2>
        {(changed || reason) && (
          <p className="text-sm text-muted-foreground">
            Lưu hoặc tải lại hồ sơ trước khi thực hiện thao tác trạng thái và
            bảo mật.
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Ngưng tài khoản giữ nguyên phân quyền và thu hồi phiên. Kích hoạt lại
          cần quyền đọc khu trọ hợp lệ hoặc Owner. Đặt lại mật khẩu cũng thu hồi
          phiên và không đổi trạng thái tài khoản.
        </p>
        {self ? (
          <p className="text-sm">
            Không thể đổi trạng thái hoặc đặt lại mật khẩu của chính mình tại
            đây. Đổi mật khẩu qua menu tài khoản.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button
              variant={account.isActive ? 'destructive' : 'outline'}
              disabled={
                command.busy ||
                changed ||
                Boolean(reason) ||
                feedback.refreshFailed ||
                command.blocked
              }
              onClick={() => setAction('status')}
            >
              {account.isActive ? 'Ngưng tài khoản' : 'Kích hoạt lại'}
            </Button>
            <Button
              variant="outline"
              disabled={
                command.busy ||
                changed ||
                Boolean(reason) ||
                feedback.refreshFailed ||
                command.blocked
              }
              onClick={() => setAction('password')}
            >
              Đặt lại mật khẩu
            </Button>
          </div>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={command.busy}
          onClick={reloadExplicitly}
        >
          Tải lại tài khoản
        </Button>
      </section>
      <section
        className="space-y-2 break-all rounded-card border bg-card p-card text-sm"
        aria-label="Lịch sử tài khoản"
      >
        <p>Tạo lúc: {metadata(account.createdAtUtc)}</p>
        <p>Người tạo: {metadata(account.createdByUserId)}</p>
        <p>Cập nhật lúc: {metadata(account.lastModifiedAtUtc)}</p>
        <p>Người cập nhật: {metadata(account.lastModifiedByUserId)}</p>
      </section>
      {action && (
        <AccountAction
          account={account}
          action={action}
          close={() => setAction(null)}
          committed={async (next) => {
            accept(next);
            setAction(null);
            await feedback.afterSave();
          }}
          reload={reload}
        />
      )}
    </div>
  );
};

const AccountAction = ({
  account,
  action,
  close,
  committed,
  reload,
}: {
  account: UserAccount;
  action: 'status' | 'password';
  close: () => void;
  committed: (next: UserAccount) => Promise<void>;
  reload: () => Promise<UserAccount | null>;
}) => {
  const command = useUserCommand(`users:${account.id}:${action}`);
  const guard = useOptionalUnsavedChanges();
  const [reason, setReason] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [snapshot, setSnapshot] = React.useState(account);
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
    if ((reason || password || confirmation) && guard)
      guard.requestAction(discard, { afterDialogClose: true });
    else discard();
  };
  useDirtyForm(Boolean(reason || password || confirmation), command.busy);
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
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent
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
            {snapshot.displayName} ·{' '}
            {action === 'password'
              ? 'Phiên đăng nhập sẽ bị thu hồi. Mật khẩu mới không có thời hạn tạm thời; không gửi email.'
              : snapshot.isActive
                ? 'Phiên đăng nhập sẽ bị thu hồi. Phân quyền được giữ nguyên.'
                : 'Cần quyền truy cập hợp lệ; phân quyền đã gỡ sẽ không tự khôi phục.'}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!confirmed || command.busy || command.blocked) return;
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
          {command.error?.kind === 'lifecycle-conflict' &&
            !snapshot.isActive && (
              <Button asChild variant="outline">
                <Link to={`/app/access/users/${snapshot.id}?scope=all`}>
                  Sửa quyền truy cập rồi quay lại tải mới
                </Link>
              </Button>
            )}
          <fieldset
            disabled={command.busy || command.blocked}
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
          <div className="flex flex-wrap justify-end gap-3">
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
              variant="destructive"
              disabled={!confirmed || command.busy || command.blocked}
            >
              {command.busy
                ? 'Đang xử lý…'
                : `Xác nhận ${title.toLocaleLowerCase('vi-VN')}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
