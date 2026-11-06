import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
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
import type { AccessRole } from '../api/access-contracts';
import { applyServerErrors } from '../lib/access-form-errors';
import {
  accessRecoveryRequired,
  useAccessFormState,
} from '../lib/access-form-state';
import { accessDetailHref, accessListHref } from '../lib/access-navigation';
import {
  capabilityProblem,
  fitsCeiling,
  resultingPermissions,
  samePermissions,
  unknownCapabilities,
} from '../lib/access-policy';

import { useAccessScope } from './use-access-scope';
import { useCapabilities } from './use-capabilities';
import { useEditorAuthority } from './use-editor-authority';
import { useMutationFeedback } from './use-mutation-feedback';

const schema = z.object({
  name: z.string().trim().min(1).max(128),
  version: uuidSchema.optional(),
  isActive: z.boolean(),
  capabilities: z.array(z.string()),
});

type RoleFormInput = z.infer<typeof schema>;

export const useRoleEditor = ({ initial }: { initial: AccessRole | null }) => {
  const t = useTranslate();
  const scope = useAccessScope();

  const client = useQueryClient();

  const navigate = useNavigate();
  const location = useLocation();
  const guard = useOptionalUnsavedChanges();
  const metadata = useCapabilities();

  const editable =
    !initial?.isProtected &&
    scope.canRoles &&
    (initial
      ? scope.global
        ? initial.propertyId === null
        : initial.propertyId === scope.propertyId
      : Boolean(scope.propertyId));

  const authority = useEditorAuthority(
    initial?.id ?? 'new',
    'access.roles.manage',
    editable,
  );
  const form = useForm<RoleFormInput>({
    resolver: localizedResolver(schema, t),
    defaultValues: initial ?? { name: '', isActive: true, capabilities: [] },
  });
  useLocalizedFormErrors(form, schema);

  const values = form.watch();

  const [created, setCreated] = React.useState<AccessRole | null>(null);

  const feedback = useMutationFeedback(`role:${initial?.id ?? 'new'}`);

  const [confirmation, setConfirmation] = React.useState<RoleFormInput | null>(
    null,
  );

  const mutation = useMutation({
    mutationFn: async (input: RoleFormInput) => {
      const fresh = await authority.verify();
      if (!fitsCeiling(input.capabilities, fresh.capabilities))
        throw {
          kind: 'validation',
          status: 400,
          title: t('common:invalidInformation'),
          fieldErrors: {
            capabilities: [
              t(
                'access:youCannotGrantCapabilitiesOutsideYourEffectivePermissions',
              ),
            ],
          },
        } as ApiError;
      const own = fresh.access;
      if (
        !fresh.global &&
        initial &&
        own &&
        initial.id === own.roleId &&
        (!input.isActive ||
          !samePermissions(
            resultingPermissions(
              { ...initial, capabilities: input.capabilities },
              own.extraCapabilities,
            ),
            own.effectiveCapabilities,
          ))
      )
        throw {
          kind: 'validation',
          status: 400,
          title: t('common:invalidInformation'),
          fieldErrors: {
            capabilities: [
              t(
                'access:youCannotChangeYourOwnEffectivePermissionsThroughThisRole',
              ),
            ],
          },
        } as ApiError;
      if (initial)
        return accessApi.writeRole(scope.propertyId, initial.id, {
          version: input.version!,
          isActive: input.isActive,
          capabilities: input.capabilities,
        });

      return accessApi.createRole(scope.propertyId!, {
        name: input.name,
        capabilities: input.capabilities,
      });
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      client.setQueryData<AccessRole[]>(scope.keys.roles(), (current) =>
        initial
          ? current?.map((role) => (role.id === result.id ? result : role))
          : [...(current ?? []), result],
      );
      changes.acceptCommitted(result);
      if (!initial) setCreated(result);
      const refreshed = await feedback.afterSave();

      if (!initial && refreshed) {
        const listSearch =
          accessListHref(location.search, scope.context.contextSearch).split(
            '?',
          )[1] ?? '';
        const go = () =>
          navigate(
            accessDetailHref(
              `/app/access/roles/${result.id}`,
              scope.context.contextSearch,
              listSearch,
            ),
            { replace: true },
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
    initial: created ??
      initial ?? { name: '', isActive: true, capabilities: [] },
    pending: mutation.isPending,
    revision: (value) => value.version,
    project: (value) => ({
      ...(initial ? {} : { name: value.name.trim() }),
      isActive: value.isActive,
      capabilities: [...new Set(value.capabilities)].sort(),
    }),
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

  const unknown = unknownCapabilities(
    initial?.capabilities ?? [],
    metadata.metadata,
  );
  const disabled =
    unknown.length > 0 ||
    Boolean(created) ||
    !editable ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    changes.stale ||
    accessRecoveryRequired(feedback.error?.kind) ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || (initial && !changes.changed)) return;
      feedback.setError(null);
      const problem =
        capabilityProblem(
          input.capabilities,
          metadata.metadata,
          !initial?.isProtected,
        ) ??
        (!fitsCeiling(
          input.capabilities,
          scope.global
            ? scope.actor?.globalCapabilities ?? []
            : scope.context.access?.effectiveCapabilities ?? [],
        )
          ? ('access:youCannotGrantCapabilitiesOutsideYourEffectivePermissions' as const)
          : null) ??
        (!scope.actor?.hasGlobalPropertyAccess &&
        initial?.id === scope.context.access?.roleId &&
        (!input.isActive ||
          !samePermissions(
            resultingPermissions(
              { ...initial!, capabilities: input.capabilities },
              scope.context.access?.extraCapabilities ?? [],
            ),
            scope.context.access?.effectiveCapabilities ?? [],
          ))
          ? ('access:youCannotChangeYourOwnEffectivePermissionsThroughThisRole' as const)
          : null);

      if (problem) {
        form.setError('capabilities', {
          type: 'validate',
          message: t(problem),
        });
        reportInvalidForm(
          form,
          {
            capabilities: { type: problem, message: t(problem) },
          },
          { inlineOnly: true },
          t,
        );

        return;
      }

      if (changes.baseline.isActive && initial && !input.isActive)
        setConfirmation(input);
      else mutation.mutate(input);
    },
    { inlineOnly: true },
    t,
  );
  const allowedMetadata = metadata.metadata.filter(
    (item) => initial?.isProtected || item.propertyEligible,
  );

  return {
    scope,
    navigate,
    location,
    metadata,
    editable,
    authority,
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
  };
};
