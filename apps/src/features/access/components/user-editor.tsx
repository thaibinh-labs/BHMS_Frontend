import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/form/field-error';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import { accessApi } from '../api/access';
import type { UserAccess } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { useUserAccessEditor } from '../hooks/use-user-access-editor';
import { type PanelProps } from '../lib/user-access-form';

import { ConfirmChange, UnknownPermissions } from './access-common';
import { AccessPage } from './access-page';
import { AssignmentEditor } from './assignment-editor';

export { projectUserAccess } from '../lib/user-access-form';

const UserForm = ({
  initial,
  active = true,
  targetRevision,
  siblingBusy = false,
  onBusyChange,
  onCommitted,
}: PanelProps & {
  initial: UserAccess;
}) => {
  const t = useTranslate();
  const {
    metadata,
    form,
    changes,
    rows,
    values,
    unknown,
    confirmation,
    setConfirmation,
    self,
    mutation,
    cancel,
    disabled,
    submit,
  } = useUserAccessEditor({
    initial,
    active,
    targetRevision,
    siblingBusy,
    onBusyChange,
    onCommitted,
  });

  return (
    <form
      aria-label={t('access:editAccess')}
      onSubmit={(event) => {
        if (disabled || !changes.changed) {
          event.preventDefault();

          return;
        }

        void submit(event);
      }}
      className="space-y-4"
    >
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
        />
      )}

      <UnknownPermissions keys={unknown} />
      {self && (
        <p className="text-sm">
          {t('access:youCannotChangeYourOwnPermissions')}
        </p>
      )}
      <div>
        <label
          htmlFor="field-isGlobalOwner"
          className="flex min-h-11 items-center gap-2 text-sm"
        >
          <Checkbox
            id="field-isGlobalOwner"
            disabled={disabled}
            checked={values.isGlobalOwner}
            aria-label={t('common:systemWideOwner')}
            aria-invalid={Boolean(form.formState.errors.isGlobalOwner)}
            aria-describedby="owner-error"
            onCheckedChange={(checked) => {
              form.setValue('isGlobalOwner', checked === true, {
                shouldDirty: true,
              });
            }}
          />
          {t('common:systemWideOwner')}
        </label>
        <FieldError
          id="owner-error"
          message={form.formState.errors.isGlobalOwner?.message}
        />
      </div>
      {values.isGlobalOwner ? (
        <p className="text-sm text-muted-foreground">
          {t('access:ownerHasSystemWideScopePropertyAssignmentsRemainInThe')}
        </p>
      ) : (
        <div
          id="field-assignments"
          tabIndex={-1}
          className="space-y-4"
          role="group"
          aria-label={t('access:propertyAccess')}
          aria-describedby="assignments-error"
        >
          {rows.fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t('access:noPropertyAssignmentsYetAddAPropertyToSelectA')}
            </p>
          )}
          {rows.fields.map((field, index) => (
            <AssignmentEditor
              key={field.id}
              form={form}
              index={index}
              disabled={disabled}
              metadata={metadata.metadata}
              onRemove={() => rows.remove(index)}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() =>
              rows.append({ propertyId: '', roleId: '', extraCapabilities: [] })
            }
          >
            {t('common:addProperty')}
          </Button>
          <FieldError
            id="assignments-error"
            message={form.formState.errors.assignments?.message}
          />
        </div>
      )}
      {active && (
        <FormActionBar
          placement="sticky"
          pending={mutation.isPending}
          unchanged={!changes.changed}
          disabledReason={
            disabled || (metadata.canCatalog && !metadata.data)
              ? self
                ? t('access:youCannotChangeYourOwnPermissions')
                : t('common:completeTheCurrentActionOrRecoverDataBeforeSaving')
              : undefined
          }
          onCancel={cancel}
        />
      )}
      <ConfirmChange
        open={active && Boolean(confirmation)}
        busy={mutation.isPending}
        title={t('access:confirmAccessChanges')}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (!disabled) confirmation?.();
        }}
      />
    </form>
  );
};

/** Reusable feature-owned panel; account composition cannot widen global Access authority. */
export const UserAccessPanel = ({
  userId,
  ...props
}: PanelProps & {
  userId: string;
}) => {
  const scope = useAccessScope();

  const enabled =
    scope.ready &&
    scope.global &&
    scope.canUsers &&
    uuidSchema.safeParse(userId).success;

  const query = useQuery({
    queryKey: scope.keys.user(userId),
    queryFn: ({ signal }) => accessApi.user(userId, signal),
    enabled,
  });

  const denied = [403, 404].includes(
    (query.error as ApiError | null)?.status ?? 0,
  );

  return !enabled ? (
    <>
      <ForbiddenState />
    </>
  ) : query.data && !denied ? (
    <UserForm key={userId} initial={query.data} {...props} />
  ) : (
    <>
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
    </>
  );
};

export const UserEditor = () => {
  const t = useTranslate();
  const { userId = '' } = useParams();

  return (
    <AccessPage title={t('access:userPermissions')} back>
      <UserAccessPanel userId={userId} />
    </AccessPage>
  );
};
