import { CirclePause, CirclePlay, KeyRound } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
  confirmationLabelClassName,
  confirmationFooterClassName,
} from '@/components/ui/dialog';
import { useTranslate } from '@/lib/i18n/instance';
import { useDirtyForm } from '@/lib/unsaved-changes';

import {
  resetUserPasswordSchema,
  userStatusSchema,
  usersApi,
  type UserAccount,
} from '../api/users';

import { PasswordFields } from './password-fields';
import { UserField, useUserCommand, validateInput } from './user-form';

export const AccountAction = ({
  account,
  action,
  close,
  committed,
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
  active?: boolean;
  onBusyChange?: (busy: boolean) => void;
  targetRevision: string;
  siblingBusy: boolean;
  restoreFocus?: () => void;
}) => {
  const t = useTranslate();
  const command = useUserCommand(`users:${account.id}:${action}`);

  React.useEffect(() => {
    onBusyChange?.(command.busy);

    return () => onBusyChange?.(false);
  }, [command.busy, onBusyChange]);

  const [reason, setReason] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [snapshot] = React.useState(account);

  const stale = snapshot.accessVersion !== targetRevision;
  const blocked = command.blocked || stale || siblingBusy;
  const title =
    action === 'password'
      ? t('users:resetPassword')
      : snapshot.isActive
        ? t('users:deactivateAccount')
        : t('common:reactivate');

  const clearSecrets = () => {
    setPassword('');
    setConfirmation('');
  };

  const requestClose = () => {
    if (command.busy) return;
    clearSecrets();
    setReason('');
    setConfirmed(false);
    command.clear();
    close();
  };

  useDirtyForm(
    Boolean(reason || password || confirmation || confirmed),
    command.busy,
  );

  return (
    <FormDialog
      title={title}
      description={
        action === 'password'
          ? t('users:valueTheUserMustSignInAgainAfterThePassword', {
              v0: snapshot.displayName,
            })
          : snapshot.isActive
            ? t('users:valueWillNotBeAbleToSignInWhileThe', {
                v0: snapshot.displayName,
              })
            : t('users:valueTheAccountNeedsValidAccessToSignIn', {
                v0: snapshot.displayName,
              })
      }
      open={active}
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
          if (!active || !confirmed || command.busy || blocked) return;

          if (action === 'password' && password !== confirmation) {
            command.setErrors({
              confirmation: t('users:passwordConfirmationDoesNotMatch'),
            });

            return;
          }

          const input = validateInput(
            action === 'password' ? resetUserPasswordSchema : userStatusSchema,
            {
              accessVersion: snapshot.accessVersion,
              reason,
              newPassword: password,
            },
            command.setErrors,
            t,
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
        <FormDialogBody>
          {siblingBusy && (
            <p role="status">
              {t('users:waitForTheOtherActionToFinishBeforeContinuing')}
            </p>
          )}

          <fieldset
            disabled={!active || command.busy || blocked}
            className="grid gap-form border-0 p-0"
          >
            {action === 'password' && (
              <PasswordFields
                password={password}
                confirmation={confirmation}
                errors={command.errors}
                onPasswordChange={setPassword}
                onConfirmationChange={setConfirmation}
              />
            )}
            <UserField
              label={t('common:reason')}
              name="reason"
              reserveErrorSpace={false}
              errors={command.errors}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <label className={confirmationLabelClassName}>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              {t('users:iConfirm') + ' '}
              {title.toLocaleLowerCase('vi-VN')}
              {' ' + t('users:forThisAccount')}
            </label>
          </fieldset>
        </FormDialogBody>
        <FormDialogFooter className={confirmationFooterClassName}>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={requestClose}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            className="h-auto min-h-touch max-w-full whitespace-normal"
            variant={
              action === 'status' && snapshot.isActive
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
            {t('users:confirmValue', { v0: title.toLocaleLowerCase('vi-VN') })}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
