import { useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import * as React from 'react';

import { FormActionBar, PageSection } from '@/components/layouts';
import { ApiErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { profileRefreshPolicy } from '@/features/users/api/users-keys';
import { useFormChanges } from '@/lib/form-changes';
import { useTranslate } from '@/lib/i18n/instance';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy } from '@/lib/query-keys';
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
}: {
  initial: UserAccount;
  revision: string;
  active: boolean;
  siblingBusy: boolean;
  onBusyChange: (busy: boolean) => void;
  committed: (next: UserAccount) => void;
}) => {
  const t = useTranslate();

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
  const changes = useFormChanges<{
    displayName: string;
  }>({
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

      <div className="grid min-w-0 items-start gap-section lg:grid-cols-2">
        <PageSection
          title={t('users:accountInformation')}
          actions={
            editing
              ? undefined
              : [
                  {
                    id: 'edit-user-profile',
                    kind: 'command',
                    label: t('users:editProfile'),
                    shortLabel: t('common:edit'),
                    icon: <Pencil aria-hidden="true" />,
                    disabledReason: blocked
                      ? t(
                          'users:completeTheCurrentActionOrRecoverDataBeforeEditing',
                        )
                      : undefined,
                    onSelect: () => setEditing(true),
                  },
                ]
          }
        >
          <AccountFacts account={account} />
          {editing && (
            <form
              aria-label={t('users:editProfile')}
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
                  t,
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
                  label={t('common:displayName')}
                  name="displayName"
                  errors={command.errors}
                  value={name}
                  maxLength={200}
                  onChange={(event) => setName(event.target.value)}
                />
                <UserField
                  label={t('users:reasonForEditing')}
                  name="reason"
                  errors={command.errors}
                  value={reason}
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                />
              </fieldset>
              <p className="text-sm text-muted-foreground">
                {t('users:editingTheDisplayNameDoesNotRevokeSessions')}
              </p>
              {active && (
                <FormActionBar
                  submitLabel={t('users:saveInformation')}
                  pending={command.busy}
                  unchanged={!changes.changed}
                  disabledReason={
                    blocked
                      ? t(
                          'common:completeTheCurrentActionOrRecoverDataBeforeSaving',
                        )
                      : undefined
                  }
                  onCancel={cancel}
                />
              )}
            </form>
          )}
        </PageSection>
        <PageSection
          title={t('users:statusAndSecurity')}
          className="border-t pt-form lg:border-l lg:border-t-0 lg:pl-section lg:pt-0"
        >
          {self ? (
            <p className="text-sm">
              {t('users:youCannotChangeYourOwnStatusOrResetYourPassword')}
            </p>
          ) : (
            <div className="flex flex-wrap gap-toolbar">
              <Button
                type="button"
                variant={account.isActive ? 'primary' : 'secondary'}
                tone={account.isActive ? 'danger' : undefined}
                disabled={dirty || blocked || command.busy}
                onClick={(event) => {
                  actionTrigger.current = event.currentTarget;
                  setAction('status');
                }}
              >
                {account.isActive
                  ? t('users:deactivateAccount')
                  : t('common:reactivate')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={dirty || blocked || command.busy}
                onClick={(event) => {
                  actionTrigger.current = event.currentTarget;
                  setAction('password');
                }}
              >
                {t('users:resetPassword')}
              </Button>
            </div>
          )}
          {dirty && (
            <p className="text-sm text-muted-foreground">
              {t(
                'users:saveOrCancelProfileEditsBeforePerformingStatusOrSecurity',
              )}
            </p>
          )}
        </PageSection>
      </div>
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
