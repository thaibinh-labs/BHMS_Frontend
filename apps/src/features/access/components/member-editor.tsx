import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { Trans } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { z } from 'zod';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { FieldError } from '@/components/ui/form/field-error';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { accessMemberQuery } from '@/features/access/api/access-keys';
import { uuidSchema } from '@/lib/api-contracts';
import { createApiError, type ApiError } from '@/lib/api-error';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import type {
  AccessRole,
  MemberAccess,
  MemberAccessWrite,
} from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { useCapabilities } from '../hooks/use-capabilities';
import { useEditorAuthority } from '../hooks/use-editor-authority';
import { useMutationFeedback } from '../hooks/use-mutation-feedback';
import { applyServerErrors } from '../lib/access-form-errors';
import {
  accessRecoveryRequired,
  projectMemberAccess,
  useAccessFormState,
} from '../lib/access-form-state';
import { accessListHref } from '../lib/access-navigation';
import {
  canAssignRole,
  capabilityProblem,
  membershipProblem,
  unknownCapabilities,
} from '../lib/access-policy';

import { ConfirmChange, UnknownPermissions } from './access-common';
import { AccessPage } from './access-page';
import { AssignmentPermissions } from './assignment-permissions';

const schema = z.object({
  accessVersion: uuidSchema,
  roleId: uuidSchema.nullable(),
  extraCapabilities: z.array(z.string()),
});

const MemberForm = ({
  initial,
  roles,
  userId,
}: {
  initial: MemberAccess;
  roles: AccessRole[];
  userId: string;
}) => {
  const t = useTranslate();
  const scope = useAccessScope();

  const client = useQueryClient();

  const guard = useOptionalUnsavedChanges();
  const navigate = useNavigate();
  const location = useLocation();

  const removed = React.useRef(false);

  const metadata = useCapabilities();
  const authority = useEditorAuthority(userId, 'access.users.manage');
  const form = useForm<MemberAccessWrite>({
    resolver: localizedResolver(schema, t),
    defaultValues: {
      accessVersion: initial.accessVersion,
      roleId: initial.roleId,
      extraCapabilities: initial.extraCapabilities,
    },
  });
  const feedback = useMutationFeedback(
    `member:${userId}`,
    // A committed removal has no member document to refetch. Authority still revalidates.
    (key) => removed.current && accessMemberQuery(key, userId),
  );

  const [confirmation, setConfirmation] =
    React.useState<MemberAccessWrite | null>(null);

  useLocalizedFormErrors(form, schema);

  const values = form.watch();
  const role = roles.find((candidate) => candidate.id === values.roleId);
  const unknown = unknownCapabilities(
    [
      ...initial.roleCapabilities,
      ...initial.extraCapabilities,
      ...(role?.capabilities ?? []),
    ],
    metadata.metadata,
  );
  const self = scope.actor?.id === userId;
  const editable =
    scope.canUsers && !self && !initial.hasGlobalAccess && authority.checked;

  const mutation = useMutation({
    mutationFn: async (input: MemberAccessWrite) => {
      const fresh = await authority.verify();

      if (input.roleId) {
        const problem = membershipProblem(
          roles.find((candidate) => candidate.id === input.roleId),
          input.extraCapabilities,
          fresh.capabilities,
          fresh.global,
        );
        if (problem)
          throw createApiError('validation', {
            status: 400,
            title: t('common:invalidInformation'),
            fieldErrors: { roleId: [t(problem)] },
          });
      }

      return accessApi.writeMember(scope.propertyId!, userId, input);
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      removed.current = result.roleId === null;
      client.setQueryData(scope.keys.member(userId), result);
      changes.acceptCommitted(result);
      if (removed.current)
        await client.invalidateQueries({
          queryKey: scope.keys.member(userId),
          exact: true,
          refetchType: 'none',
        });
      const refreshed = await feedback.afterSave();

      if (removed.current && refreshed) {
        const go = () =>
          navigate(
            accessListHref(location.search, scope.context.contextSearch),
          );
        if (guard) guard.approved(go);
        else go();
      }
    },
    onError: (error: ApiError) => {
      setConfirmation(null);
      feedback.fail(error);
      applyServerErrors(form, error);
    },
  });

  const changes = useAccessFormState({
    form,
    initial,
    pending: mutation.isPending,
    revision: (value) => value.accessVersion,
    project: projectMemberAccess,
  });

  const cancel = () => {
    const discard = () => {
      changes.acceptReload(changes.baseline);
      if (!accessRecoveryRequired(feedback.error?.kind))
        feedback.setError(null);
    };

    if (changes.changed && guard) guard.requestAction(discard);
    else discard();
  };

  const disabled =
    unknown.length > 0 ||
    removed.current ||
    !editable ||
    mutation.isPending ||
    scope.context.isValidating ||
    changes.stale ||
    accessRecoveryRequired(feedback.error?.kind) ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || !changes.changed) return;
      feedback.setError(null);

      if (input.roleId === null) {
        form.setError('roleId', {
          message: t('access:selectAnActiveRoleAtThisProperty'),
        });
        reportInvalidForm(
          form,
          {
            roleId: {
              type: 'validate',
              message: t('access:selectAnActiveRoleAtThisProperty'),
            },
          },
          { inlineOnly: true },
          t,
        );

        return;
      }

      const grantsProblem = capabilityProblem(
        input.extraCapabilities,
        metadata.metadata,
        undefined,
      );

      if (grantsProblem) {
        form.setError('extraCapabilities', {
          type: grantsProblem,
          message: t(grantsProblem),
        });
        reportInvalidForm(
          form,
          {
            extraCapabilities: {
              type: grantsProblem,
              message: t(grantsProblem),
            },
          },
          { inlineOnly: true },
          t,
        );

        return;
      }

      const problem =
        role && !canAssignRole(role, scope.propertyId!)
          ? ('access:selectAnActiveRoleAtThisProperty' as const)
          : membershipProblem(
              role,
              input.extraCapabilities,
              scope.context.access?.effectiveCapabilities ?? [],
              Boolean(scope.actor?.hasGlobalPropertyAccess),
            );

      if (problem) {
        form.setError('roleId', { type: problem, message: t(problem) });
        reportInvalidForm(
          form,
          {
            roleId: { type: problem, message: t(problem) },
          },
          { inlineOnly: true },
          t,
        );

        return;
      }

      mutation.mutate(input);
    },
    { inlineOnly: true },
    t,
  );

  return (
    <AccessPage
      title={t('common:memberAccess')}
      back
      actions={[
        {
          id: 'remove-member',
          kind: 'command',
          label: t('access:removeMemberFromProperty'),
          shortLabel: t('access:removeMember'),
          icon: <UserMinus aria-hidden="true" className="size-4" />,
          tone: 'destructive',
          disabledReason:
            disabled || !values.roleId
              ? t(
                  'access:validPermissionsAndCurrentDataAreRequiredBeforeRemovingA',
                )
              : undefined,
          pending: mutation.isPending,
          onSelect: () => {
            if (disabled || !values.roleId) return;
            feedback.setError(null);
            setConfirmation({
              accessVersion: values.accessVersion,
              roleId: null,
              extraCapabilities: [],
            });
          },
        },
      ]}
    >
      <form
        aria-label={t('common:memberAccess')}
        onSubmit={(event) => {
          if (disabled || !changes.changed) {
            event.preventDefault();

            return;
          }

          void submit(event);
        }}
        className="min-w-0 space-y-4"
      >
        {metadata.isError && (
          <QueryState
            pending={false}
            error={metadata.error}
            retry={() => void metadata.refetch()}
          />
        )}

        {removed.current && (
          <p role="status" className="text-sm">
            {t('access:memberRemovedFromThePropertyReturnToTheListTo')}
          </p>
        )}
        {self && (
          <p className="text-sm">
            {t('access:youCannotChangeYourOwnPermissions')}
          </p>
        )}
        {initial.hasGlobalAccess && (
          <p className="text-sm">
            {t('access:ownerAccessIsManagedAtSystemScope')}
          </p>
        )}
        <UnknownPermissions keys={unknown} />
        <fieldset disabled={disabled} className="min-w-0 space-y-3">
          <label htmlFor="field-roleId" className="block text-sm font-medium">
            {t('access:propertyRole')}
          </label>
          <Select
            value={values.roleId ?? SELECT_EMPTY_VALUE}
            onValueChange={(value) =>
              form.setValue(
                'roleId',
                value === SELECT_EMPTY_VALUE ? null : value,
                {
                  shouldDirty: true,
                  shouldValidate: true,
                },
              )
            }
          >
            <SelectTrigger
              id="field-roleId"
              className="max-w-xl"
              aria-invalid={Boolean(form.formState.errors.roleId)}
              aria-describedby="role-error"
            >
              <SelectValue placeholder={t('common:selectRole')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>
                {t('common:selectRole')}
              </SelectItem>
              {roles
                .filter(
                  (candidate) =>
                    canAssignRole(candidate, scope.propertyId!) ||
                    candidate.id === values.roleId,
                )
                .map((candidate) => (
                  <SelectItem
                    key={candidate.id}
                    value={candidate.id}
                    disabled={!canAssignRole(candidate, scope.propertyId!)}
                  >
                    {candidate.name}
                    {!candidate.isActive ? t('common:inactive2') : ''}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <FieldError
            id="role-error"
            message={form.formState.errors.roleId?.message}
          />
          <AssignmentPermissions
            inherited={
              role?.capabilities ??
              (values.roleId === initial.roleId ? initial.roleCapabilities : [])
            }
            additional={values.extraCapabilities}
            metadata={metadata.metadata}
            ready={Boolean(role && values.roleId)}
            disabled={disabled}
            ceiling={
              scope.actor?.hasGlobalPropertyAccess
                ? metadata.metadata
                    .filter((item) => item.propertyEligible)
                    .map((item) => item.key)
                : scope.context.access?.effectiveCapabilities ?? []
            }
            fieldId="field-extraCapabilities"
            errorId="grants-error"
            error={form.formState.errors.extraCapabilities?.message}
            onChange={(keys) =>
              form.setValue('extraCapabilities', keys, { shouldDirty: true })
            }
          />
        </fieldset>
        <FormActionBar
          placement="sticky"
          pending={mutation.isPending}
          unchanged={!changes.changed}
          disabledReason={
            disabled
              ? t(
                  'access:validPermissionsAndCurrentDataAreRequiredBeforeSaving',
                )
              : undefined
          }
          onCancel={cancel}
        />
        <ConfirmChange
          open={Boolean(confirmation)}
          busy={mutation.isPending}
          title={t('access:removeMemberFromValue', {
            v0: scope.context.property?.name ?? t('common:property2'),
          })}
          description={
            <Trans
              ns="access"
              i18nKey="memberWillLoseAccess"
              values={{ v0: initial.displayName }}
              components={[<span key="user" className="break-all" />]}
            />
          }
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            if (confirmation && !disabled) mutation.mutate(confirmation);
          }}
        />
      </form>
    </AccessPage>
  );
};

export const MemberEditor = () => {
  const t = useTranslate();
  const { userId = '' } = useParams();
  const scope = useAccessScope();

  const enabled =
    scope.ready &&
    scope.canUsers &&
    Boolean(scope.propertyId) &&
    uuidSchema.safeParse(userId).success;

  const member = useQuery({
    queryKey: scope.keys.member(userId),
    queryFn: ({ signal }) =>
      accessApi.member(scope.propertyId!, userId, signal),
    enabled,
  });
  const roles = useQuery({
    queryKey: scope.keys.roles(),
    queryFn: ({ signal }) => accessApi.roles(scope.propertyId!, signal),
    enabled,
  });

  if (
    enabled &&
    member.data &&
    roles.data &&
    ![403, 404].includes((member.error as ApiError | null)?.status ?? 0)
  ) {
    return (
      <MemberForm
        key={`${scope.propertyId}:${userId}`}
        initial={member.data}
        roles={roles.data}
        userId={userId}
      />
    );
  }

  return (
    <AccessPage title={t('common:memberAccess')} back>
      {!enabled ? (
        <ForbiddenState />
      ) : (
        <QueryState
          pending={member.isPending || roles.isPending}
          error={member.error ?? roles.error}
          retry={() => {
            void member.refetch();
            void roles.refetch();
          }}
        />
      )}
    </AccessPage>
  );
};
