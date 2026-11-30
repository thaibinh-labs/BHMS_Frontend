import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShieldAlert } from 'lucide-react';
import * as React from 'react';

import { FormActionBar } from '@/components/layouts';
import { ApiErrorState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FormDialog,
  FormDialogFooter,
  confirmationFooterClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { useFormChanges } from '@/lib/form-changes';
import { useTranslate } from '@/lib/i18n/instance';
import { validationIssue } from '@/lib/i18n/validation-issue';
import { useOperationFeedback } from '@/lib/operation-feedback';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  userAccessSchema,
  usersApi,
  type UserAccessWrite,
  type UserAccount,
} from '../api/users';
import { profileRefreshPolicy, usersKeys } from '../api/users-keys';

import { AssignmentFields, type AssignmentDraft } from './assignment-fields';
import { useUserCommand, validateInput } from './user-form';

type Row = AssignmentDraft & { key: string };

const toRows = (account: UserAccount): Row[] =>
  account.assignments.map((assignment) => ({
    ...assignment,
    key: crypto.randomUUID(),
  }));

const project = ({
  isGlobalOwner,
  assignments,
}: {
  isGlobalOwner: boolean;
  assignments: readonly AssignmentDraft[];
}) => ({
  isGlobalOwner,
  assignments: isGlobalOwner
    ? []
    : assignments
        .map(({ propertyId, role }) => ({ propertyId, role }))
        .sort((a, b) => a.propertyId.localeCompare(b.propertyId)),
});

const accessWriteSchema = userAccessSchema.superRefine((value, context) => {
  if (
    new Set(value.assignments.map((item) => item.propertyId)).size !==
    value.assignments.length
  )
    context.addIssue({
      code: 'custom',
      path: ['assignments'],
      ...validationIssue('users:thisPropertyIsAlreadyAssignedInAnotherRow'),
    });
});

/** Owner flag and (Property, role) assignments of one account; Owner-only. */
export const UserAccessPanel = ({
  account,
  revision,
  active,
  siblingBusy,
  onBusyChange,
  committed,
}: {
  account: UserAccount;
  revision: string;
  active: boolean;
  siblingBusy: boolean;
  onBusyChange: (busy: boolean) => void;
  committed: (next: UserAccount) => void;
}) => {
  const t = useTranslate();
  const { actor, revalidateActor } = useSession();

  const client = useQueryClient();

  const guard = useOptionalUnsavedChanges();
  const command = useUserCommand(`users:${account.id}:access`);
  const roles = useQuery({
    queryKey: usersKeys.roles(actor),
    queryFn: ({ signal }) => usersApi.roles(signal),
  });

  const [baseline, setBaseline] = React.useState(account);
  const [owner, setOwner] = React.useState(account.isGlobalOwner);
  const [rows, setRows] = React.useState(() => toRows(account));
  const [pending, setPending] = React.useState<UserAccessWrite | null>(null);

  const changes = useFormChanges<{
    isGlobalOwner: boolean;
    assignments: readonly AssignmentDraft[];
  }>({
    values: { isGlobalOwner: owner, assignments: rows },
    initialValues: baseline,
    project,
  });

  const refreshPolicy = profileRefreshPolicy(actor, account.id);
  const feedback = useOperationFeedback({
    actorId: actor?.id,
    resource: `users:${account.id}:access`,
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

  const accept = (next: UserAccount) => {
    setBaseline(next);
    setOwner(next.isGlobalOwner);
    setRows(toRows(next));
    changes.acceptReload(next);
  };

  React.useEffect(() => {
    onBusyChange(
      command.busy || feedback.refreshFailed || feedback.isRecovering,
    );

    return () => onBusyChange(false);
  }, [
    command.busy,
    feedback.refreshFailed,
    feedback.isRecovering,
    onBusyChange,
  ]);

  React.useEffect(() => {
    // Only a pristine panel adopts a background read; a dirty draft keeps its revision.
    if (
      account.accessVersion !== baseline.accessVersion &&
      !changes.changed &&
      !command.busy
    ) {
      setBaseline(account);
      setOwner(account.isGlobalOwner);
      setRows(toRows(account));
      changes.acceptReload(account);
    }
  }, [account, baseline.accessVersion, changes, command.busy]);

  useDirtyForm(changes.changed, command.busy);

  const self = actor?.id === account.id;
  const stale = baseline.accessVersion !== revision;
  const disabled =
    !active ||
    self ||
    stale ||
    siblingBusy ||
    command.busy ||
    command.blocked ||
    feedback.refreshFailed;

  const cancel = () => {
    const discard = () => {
      setOwner(baseline.isGlobalOwner);
      setRows(toRows(baseline));
      if (!command.blocked) command.clear();
    };

    if (changes.changed && guard) guard.requestAction(discard);
    else discard();
  };

  const save = async () => {
    if (!pending) return;
    const result = await command.run(() =>
      usersApi.replaceAccess(account.id, pending),
    );
    setPending(null);
    if (!result) return;
    accept(result.value);
    committed(result.value);
    await feedback.afterSave();
  };

  return (
    <form
      aria-label={t('users:editAccess')}
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || !changes.changed) return;
        const input = validateInput(
          accessWriteSchema,
          {
            accessVersion: baseline.accessVersion,
            ...project({ isGlobalOwner: owner, assignments: rows }),
          },
          command.setErrors,
          t,
        );
        if (input) setPending(input);
      }}
    >
      {command.error?.kind === 'forbidden' && (
        <ApiErrorState error={command.error} />
      )}
      {self && (
        <p className="text-sm">
          {t('users:youCannotChangeYourOwnPermissions')}
        </p>
      )}
      <label
        htmlFor="field-isGlobalOwner"
        className="flex min-h-11 items-center gap-2 text-sm"
      >
        <Checkbox
          id="field-isGlobalOwner"
          disabled={disabled}
          checked={owner}
          aria-describedby="isGlobalOwner-error"
          onCheckedChange={(checked) => setOwner(checked === true)}
        />
        {t('common:systemWideOwner')}
      </label>
      <FieldError
        id="isGlobalOwner-error"
        message={command.errors.isGlobalOwner}
      />
      {owner ? (
        <p className="text-sm text-muted-foreground">
          {t(
            'users:theAccountHasSystemAdministrationAccessNoIndividualPropertyAssignments',
          )}
        </p>
      ) : (
        <div
          id="field-assignments"
          tabIndex={-1}
          role="group"
          aria-label={t('users:assignedProperties')}
          aria-describedby="assignments-error"
          className="space-y-4"
        >
          {roles.isError && (
            <QueryState
              pending={false}
              error={roles.error}
              retry={() => void roles.refetch()}
            />
          )}
          {rows.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t('common:noAssignedProperties')}
            </p>
          )}
          {rows.map((row, index) => (
            <AssignmentFields
              key={row.key}
              index={index}
              value={row}
              roles={roles.data}
              field={(name) => `assignments.${index}.${name}`}
              errors={command.errors}
              excludedIds={rows
                .filter((other) => other.key !== row.key)
                .map((other) => other.propertyId)}
              disabled={disabled}
              onChange={(next) =>
                setRows((old) =>
                  old.map((item) =>
                    item.key === row.key ? { ...next, key: row.key } : item,
                  ),
                )
              }
              onRemove={() =>
                setRows((old) => old.filter((item) => item.key !== row.key))
              }
            />
          ))}
          <Button
            type="button"
            variant="outline"
            icon={<Plus aria-hidden="true" className="size-4" />}
            disabled={disabled}
            onClick={() =>
              setRows((old) => [
                ...old,
                { key: crypto.randomUUID(), propertyId: '', role: '' },
              ])
            }
          >
            {t('common:addProperty')}
          </Button>
          <FieldError
            id="assignments-error"
            message={command.errors.assignments}
          />
        </div>
      )}
      {active && (
        <FormActionBar
          placement="sticky"
          pending={command.busy}
          unchanged={!changes.changed}
          disabledReason={
            disabled
              ? self
                ? t('users:youCannotChangeYourOwnPermissions')
                : t('common:completeTheCurrentActionOrRecoverDataBeforeSaving')
              : undefined
          }
          onCancel={cancel}
        />
      )}
      <FormDialog
        role="alertdialog"
        size="sm"
        title={t('users:confirmAccessChanges')}
        description={t('users:changesMayRevokeAccessAndRequireTheUserToSign')}
        open={active && Boolean(pending)}
        busy={command.busy}
        close={() => setPending(null)}
      >
        <FormDialogFooter className={confirmationFooterClassName}>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={() => setPending(null)}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            icon={<ShieldAlert aria-hidden="true" className="size-4" />}
            disabled={command.busy}
            isLoading={command.busy}
            onClick={() => void save()}
          >
            {t('common:confirm')}
          </Button>
        </FormDialogFooter>
      </FormDialog>
    </form>
  );
};
