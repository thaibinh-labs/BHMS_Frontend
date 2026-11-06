import { useQuery } from '@tanstack/react-query';
import { History, Plus, Save } from 'lucide-react';
import { useLocation, useParams } from 'react-router';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { Switch } from '@/components/ui/form/switch';
import { auditEntry } from '@/config/audit-entry';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import { accessApi } from '../api/access';
import type { AccessRole } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { useRoleEditor } from '../hooks/use-role-editor';
import { accessDetailHref, accessListHref } from '../lib/access-navigation';
import { protectedCapabilities } from '../lib/access-policy';

import {
  ConfirmChange,
  MissingRecord,
  UnknownPermissions,
} from './access-common';
import { AccessPage } from './access-page';
import { RolePermissionMatrix } from './role-permission-matrix';

const RoleForm = ({ initial }: { initial: AccessRole | null }) => {
  const t = useTranslate();
  const {
    scope,
    navigate,
    location,
    metadata,
    editable,
    form,
    values,
    created,
    feedback,
    confirmation,
    setConfirmation,
    mutation,
    changes,
    cancel,
    unknown,
    disabled,
    submit,
    allowedMetadata,
  } = useRoleEditor({ initial });

  return (
    <form
      aria-label={t('access:editRole')}
      onSubmit={(event) => {
        if (disabled || (initial && !changes.changed)) {
          event.preventDefault();

          return;
        }

        void submit(event);
      }}
      className="min-w-0 max-w-full space-y-4"
    >
      <div className="flex min-w-0 flex-wrap items-end gap-form">
        <div className="grid min-w-0 flex-1 gap-2">
          <InputField
            label={t('access:roleName')}
            className="min-w-0 max-w-md"
            maxLength={128}
            readOnly={Boolean(initial)}
            disabled={disabled}
            {...form.register('name')}
            error={form.formState.errors.name?.message}
          />
        </div>
        <label
          htmlFor="role-active"
          className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-3 has-[:disabled]:cursor-not-allowed"
        >
          <span id="role-active-description" className="text-sm font-medium">
            {t('common:status')}
          </span>
          <Switch
            id="role-active"
            aria-label={t('access:activeRole')}
            aria-describedby="role-active-description"
            checked={values.isActive}
            disabled={disabled || Boolean(initial?.isProtected)}
            onCheckedChange={(checked) =>
              form.setValue('isActive', checked, { shouldDirty: true })
            }
          />
        </label>
      </div>
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
          notificationOnly
        />
      )}

      {created && !feedback.refreshFailed && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const listSearch =
              accessListHref(
                location.search,
                scope.context.contextSearch,
              ).split('?')[1] ?? '';
            navigate(
              accessDetailHref(
                `/app/access/roles/${created.id}`,
                scope.context.contextSearch,
                listSearch,
              ),
              { replace: true },
            );
          }}
        >
          {t('access:openCreatedRole')}
        </Button>
      )}
      <UnknownPermissions keys={unknown} />
      {!editable && !initial?.isProtected && (
        <p className="text-sm">
          {t('access:thisRoleIsReadOnlyInTheCurrentScopeShared')}
        </p>
      )}
      {initial?.isProtected && (
        <p className="text-sm text-muted-foreground">
          {t('access:theProtectedOwnerRoleIsReadOnlyThereIsCurrently')}
        </p>
      )}
      <div
        id="field-capabilities"
        tabIndex={-1}
        role="group"
        aria-label={t('access:rolePermissions')}
        aria-describedby="role-capabilities-error"
      >
        <RolePermissionMatrix
          invalid={Boolean(form.formState.errors.capabilities)}
          metadata={allowedMetadata}
          value={values.capabilities}
          ceiling={
            scope.global
              ? scope.actor?.globalCapabilities ?? []
              : scope.context.access?.effectiveCapabilities ?? []
          }
          locked={initial?.isProtected ? protectedCapabilities : []}
          disabled={disabled}
          onChange={(keys) =>
            form.setValue('capabilities', keys, { shouldDirty: true })
          }
        />
      </div>
      <FieldError
        id="role-capabilities-error"
        message={form.formState.errors.capabilities?.message}
      />
      {initial && changes.changed && (
        <section
          aria-label={t('access:impactOfRoleChanges')}
          className="space-y-2 rounded-card border p-3 text-sm"
        >
          <h2 className="font-medium">{t('access:changeImpact')}</h2>
          <p>
            {initial.propertyId
              ? t('access:appliesToMembersUsingTheRoleAtThisProperty')
              : t('access:appliesToUsersOfThisSharedRoleAcrossProperties')}
          </p>
          <p>
            {t('access:add')}{' '}
            {values.capabilities
              .filter((key) => !changes.baseline.capabilities.includes(key))
              .join(', ') || t('access:none')}
          </p>
          <p>
            {t('access:remove')}{' '}
            {changes.baseline.capabilities
              .filter((key) => !values.capabilities.includes(key))
              .join(', ') || t('access:none')}
          </p>
          {values.isActive !== changes.baseline.isActive && (
            <p>
              {values.isActive
                ? t(
                    'access:reactivateTheRoleDefinitionRemovedMembershipsAndExtraCapabilitiesAre',
                  )
                : t(
                    'access:deactivationRemovesRelatedMembershipsAndExtraCapabilities',
                  )}
            </p>
          )}
          <p>
            {t(
              'access:affectedUserCountsAndReadAccessRequirementsAreCheckedWhen',
            )}
          </p>
        </section>
      )}
      {!initial?.isProtected && (
        <FormActionBar
          placement="sticky"
          pending={mutation.isPending}
          unchanged={Boolean(initial && !changes.changed)}
          submitLabel={
            initial ? t('common:saveChanges') : t('common:createRole')
          }
          submitIcon={
            initial ? (
              <Save aria-hidden="true" className="size-4" />
            ) : (
              <Plus aria-hidden="true" className="size-4" />
            )
          }
          disabledReason={
            disabled
              ? t('access:thisRoleIsReadOnlyOrPermissionsAndDataMust')
              : undefined
          }
          onCancel={cancel}
        />
      )}
      <ConfirmChange
        open={Boolean(confirmation)}
        busy={mutation.isPending}
        title={t('access:deactivateRoleValue', { v0: changes.baseline.name })}
        description={t(
          'access:deactivationRemovesMembersUsingThisRoleAndAllRelatedExtra',
        )}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (confirmation && !disabled) mutation.mutate(confirmation);
        }}
      />
    </form>
  );
};

export const RoleEditor = () => {
  const t = useTranslate();
  const { roleId = '' } = useParams();
  const scope = useAccessScope();
  const location = useLocation();

  const create = roleId === 'new';
  const allowed = create
    ? Boolean(scope.propertyId && scope.canRoles)
    : uuidSchema.safeParse(roleId).success &&
      (scope.global ? scope.canRoles : scope.canRoles || scope.canUsers);

  const query = useQuery({
    queryKey: scope.keys.roles(),
    queryFn: ({ signal }) => accessApi.roles(scope.propertyId, signal),
    enabled: scope.ready && allowed && !create,
  });

  const role =
    allowed &&
    ![403, 404].includes((query.error as ApiError | null)?.status ?? 0)
      ? query.data?.find((item) => item.id === roleId)
      : undefined;

  return (
    <AccessPage
      title={
        create
          ? t('common:createRole')
          : role?.name ?? t('access:roleInformation')
      }
      back
      showScope={false}
      actions={
        role &&
        !query.isError &&
        (role.propertyId
          ? role.propertyId === scope.propertyId &&
            scope.context.can('audit.read')
          : scope.actor?.isActive &&
            scope.actor.hasGlobalPropertyAccess &&
            scope.actor.globalCapabilities.includes('audit.read'))
          ? [
              {
                id: 'role-history',
                kind: 'link',
                label: t('access:roleHistory'),
                shortLabel: t('common:history'),
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  role.propertyId,
                  'Role',
                  role.id,
                  role.propertyId
                    ? location.pathname + location.search
                    : `${location.pathname}?scope=all`,
                ),
              },
            ]
          : []
      }
    >
      {!allowed ? (
        <>
          <ForbiddenState />
        </>
      ) : create ? (
        <RoleForm key={`${scope.propertyId}:new`} initial={null} />
      ) : query.data &&
        ![403, 404].includes((query.error as ApiError | null)?.status ?? 0) ? (
        role ? (
          <RoleForm key={`${scope.propertyId}:${roleId}`} initial={role} />
        ) : (
          <MissingRecord />
        )
      ) : (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
          notificationOnly
        />
      )}
    </AccessPage>
  );
};
