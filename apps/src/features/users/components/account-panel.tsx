import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

import { FormActionBar, PageSection } from '@/components/layouts';
import { ApiErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useFormChanges } from '@/lib/form-changes';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy, profileRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  updateUserProfileSchema,
  usersApi,
  type UserAccount,
} from '../api/users';

import { AccountAction } from './account-action';
import { AccountFacts } from './account-facts';
import { UserField, useUserCommand, validateInput } from './user-form';

export const AccountPanel = ({
  initial,
  revision,
  active,
  siblingBusy,
  onBusyChange,
  committed,
  reload,
}: {
  initial: UserAccount;
  revision: string;
  active: boolean;
  siblingBusy: boolean;
  onBusyChange: (busy: boolean) => void;
  committed: (next: UserAccount) => void;
  reload: () => Promise<UserAccount | null>;
}) => {
  const [account, setAccount] = React.useState(initial);
  const [name, setName] = React.useState(initial.displayName);
  const [reason, setReason] = React.useState('');
  const [editing, setEditing] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const actionTrigger = React.useRef<HTMLButtonElement | null>(null);
  const [action, setAction] = React.useState<'status' | 'password' | null>(
    null,
  );
  const { actor, revalidateActor } = useSession();
  const client = useQueryClient();
  const guard = useOptionalUnsavedChanges();
  const command = useUserCommand(`users:${account.id}:profile`);
  const changes = useFormChanges<{ displayName: string }>({
    values: { displayName: name },
    initialValues: account,
    project: (value) => ({ displayName: value.displayName.trim() }),
  });
  const dirty = changes.changed || Boolean(reason);
  const stale =
    account.accessVersion !== revision ||
    account.accessVersion !== initial.accessVersion;
  const refreshAll = React.useRef(false);
  const refreshPolicy = (query: { queryKey: readonly unknown[] }) =>
    (refreshAll.current
      ? actorRefreshPolicy(actor)
      : profileRefreshPolicy(actor, account.id))(query);
  const feedback = useOperationFeedback({
    actorId: actor?.id,
    resource: `users:${account.id}`,
    refresh: () =>
      withQueryFeedbackOwner(client, refreshPolicy, async () => {
        const results = await Promise.allSettled([
          invalidateQueriesAndWait(client, refreshPolicy),
          revalidateActor(),
        ]);
        const failure = results.find((result) => result.status === 'rejected');
        if (failure?.status === 'rejected') throw failure.reason;
      }),
  });
  React.useEffect(() => {
    onBusyChange(
      command.busy ||
        actionBusy ||
        feedback.refreshFailed ||
        feedback.isRecovering,
    );
    return () => onBusyChange(false);
  }, [
    command.busy,
    actionBusy,
    feedback.refreshFailed,
    feedback.isRecovering,
    onBusyChange,
  ]);
  const accept = (next: UserAccount, fromWrite = false) => {
    setAccount(next);
    setName(next.displayName);
    setReason('');
    if (fromWrite) changes.acceptCommitted(next);
    else changes.acceptReload(next);
    command.clear();
  };
  React.useEffect(() => {
    if (
      initial.accessVersion !== account.accessVersion &&
      !dirty &&
      !command.busy
    ) {
      setAccount(initial);
      setName(initial.displayName);
      changes.acceptReload(initial);
    }
    // Only a pristine sibling can adopt a background read. Dirty drafts keep their revision.
  }, [initial, account.accessVersion, dirty, command.busy, changes]);
  useDirtyForm(dirty, command.busy);
  const reloadExplicitly = () => {
    const run = () =>
      void reload().then((next) => {
        if (next) accept(next);
      });
    if (dirty && guard) guard.requestAction(run);
    else run();
  };
  const cancel = () => {
    const discard = () => {
      setName(account.displayName);
      setReason('');
      if (!command.blocked) command.clear();
      setEditing(false);
    };
    if (dirty && guard) guard.requestAction(discard);
    else discard();
  };
  const blocked =
    command.blocked || feedback.refreshFailed || stale || siblingBusy;
  const self = actor?.id === account.id;
  return (
    <div className="space-y-section">
      {command.error?.kind === 'forbidden' && (
        <ApiErrorState error={command.error} />
      )}
      {(stale || command.blocked || feedback.refreshFailed) &&
        command.error?.kind !== 'forbidden' && (
          <div
            role="region"
            aria-label="Khôi phục tài khoản"
            className="space-y-3 rounded-card border border-warning p-3 text-sm"
          >
            <p>
              {feedback.refreshFailed
                ? 'Đã lưu thay đổi. Cần xác thực lại dữ liệu và quyền truy cập.'
                : 'Bản nháp vẫn được giữ. Tải lại tài khoản trước khi tiếp tục.'}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={command.busy}
              onClick={reloadExplicitly}
            >
              Tải lại tài khoản
            </Button>
            {feedback.refreshFailed && (
              <Button
                type="button"
                variant="outline"
                disabled={feedback.isRecovering}
                onClick={() => void feedback.recover()}
              >
                Xác thực lại dữ liệu
              </Button>
            )}
          </div>
        )}
      <PageSection title="Thông tin tài khoản">
        <AccountFacts account={account} />
        {!editing ? (
          <Button
            type="button"
            variant="outline"
            disabled={blocked}
            onClick={() => setEditing(true)}
          >
            Chỉnh sửa hồ sơ
          </Button>
        ) : (
          <form
            aria-label="Chỉnh sửa hồ sơ"
            noValidate
            className="max-w-page-narrow space-y-form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!active || !changes.changed || blocked || command.busy)
                return;
              const input = validateInput(
                updateUserProfileSchema,
                {
                  accessVersion: account.accessVersion,
                  displayName: name,
                  reason,
                },
                command.setErrors,
              );
              if (!input) return;
              const result = await changes.guardSubmit(() =>
                command.run(() => usersApi.update(account.id, input)),
              )({ displayName: name });
              if (result) {
                accept(result.value, true);
                committed(result.value);
                setEditing(false);
                refreshAll.current = false;
                await feedback.afterSave();
              }
            }}
          >
            <fieldset
              disabled={!active || command.busy || blocked}
              className="grid min-w-0 gap-4 border-0 p-0"
            >
              <UserField
                label="Tên hiển thị"
                name="displayName"
                errors={command.errors}
                value={name}
                maxLength={200}
                onChange={(event) => setName(event.target.value)}
              />
              <UserField
                label="Lý do chỉnh sửa"
                name="reason"
                errors={command.errors}
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
              />
            </fieldset>
            <p className="text-sm text-muted-foreground">
              Chỉnh sửa tên hiển thị không thu hồi phiên đăng nhập.
            </p>
            {active && (
              <FormActionBar
                submitLabel="Lưu thông tin"
                pending={command.busy}
                unchanged={!changes.changed}
                disabledReason={
                  blocked
                    ? 'Cần hoàn tất thao tác hoặc khôi phục dữ liệu trước khi lưu.'
                    : undefined
                }
                onCancel={cancel}
              />
            )}
          </form>
        )}
      </PageSection>
      <PageSection
        title="Trạng thái và bảo mật"
        description="Thay đổi trạng thái hoặc mật khẩu thu hồi phiên đăng nhập; phân quyền được giữ nguyên."
      >
        {self ? (
          <p className="text-sm">
            Không thể đổi trạng thái hoặc đặt lại mật khẩu của chính mình tại
            đây. Đổi mật khẩu qua menu tài khoản.
          </p>
        ) : (
          <div className="flex flex-wrap gap-toolbar">
            <Button
              type="button"
              variant={account.isActive ? 'destructive' : 'outline'}
              disabled={dirty || blocked || command.busy}
              onClick={(event) => {
                actionTrigger.current = event.currentTarget;
                setAction('status');
              }}
            >
              {account.isActive ? 'Ngưng tài khoản' : 'Kích hoạt lại'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={dirty || blocked || command.busy}
              onClick={(event) => {
                actionTrigger.current = event.currentTarget;
                setAction('password');
              }}
            >
              Đặt lại mật khẩu
            </Button>
          </div>
        )}
        {dirty && (
          <p className="text-sm text-muted-foreground">
            Lưu hoặc hủy chỉnh sửa hồ sơ trước khi thực hiện thao tác trạng thái
            và bảo mật.
          </p>
        )}
      </PageSection>
      <details className="text-sm">
        <summary className="min-h-touch cursor-pointer py-3 font-medium">
          Lịch sử tài khoản
        </summary>
        <dl className="grid gap-3 break-words text-metadata text-muted-foreground sm:grid-cols-2">
          {Object.entries({
            'Tạo lúc': account.createdAtUtc,
            'Người tạo': account.createdByUserId,
            'Cập nhật lúc': account.lastModifiedAtUtc,
            'Người cập nhật': account.lastModifiedByUserId,
          }).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value ?? 'Không có dữ liệu'}</dd>
            </div>
          ))}
        </dl>
      </details>
      {action && (
        <AccountAction
          account={account}
          active={active}
          targetRevision={revision}
          siblingBusy={siblingBusy}
          onBusyChange={setActionBusy}
          action={action}
          close={() => setAction(null)}
          restoreFocus={() => actionTrigger.current?.focus()}
          reload={reload}
          committed={async (next) => {
            accept(next, true);
            committed(next);
            setAction(null);
            refreshAll.current = true;
            await feedback.afterSave();
          }}
        />
      )}
    </div>
  );
};
