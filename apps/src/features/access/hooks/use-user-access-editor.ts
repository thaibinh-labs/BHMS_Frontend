import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';

import { accessKeys } from '@/features/access/api/access-keys';
import { uuidSchema } from '@/lib/api-contracts';
import { createApiError, type ApiError } from '@/lib/api-error';
import { useRHFFormChanges } from '@/lib/form-changes';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
  assignmentSchema,
  type UserAccess,
  type UserAccessWrite,
} from '../api/access-contracts';
import { applyServerErrors } from '../lib/access-form-errors';
import {
  canAssignRole,
  capabilityProblem,
  membershipProblem,
  unknownCapabilities,
} from '../lib/access-policy';
import { projectUserAccess, type PanelProps } from '../lib/user-access-form';

import { useAccessScope } from './use-access-scope';
import { useCapabilities } from './use-capabilities';
import { useEditorAuthority } from './use-editor-authority';
import { useMutationFeedback } from './use-mutation-feedback';

const schema = z
  .object({
    accessVersion: uuidSchema,
    isGlobalOwner: z.boolean(),
    assignments: z.array(
      z.object({
        propertyId: z.string(),
        roleId: z.string(),
        extraCapabilities: z.array(z.string()),
      }),
    ),
  })
  .superRefine((value, context) => {
    if (value.isGlobalOwner) return;
    value.assignments.forEach((assignment, index) => {
      const result = assignmentSchema.safeParse(assignment);
      if (!result.success)
        result.error.issues.forEach((issue) =>
          context.addIssue({
            ...issue,
            path: ['assignments', index, ...issue.path],
          }),
        );
    });
    if (
      new Set(value.assignments.map((item) => item.propertyId)).size !==
      value.assignments.length
    )
      context.addIssue({
        code: 'custom',
        path: ['assignments'],
        params: { validationKey: 'access:eachPropertyCanOnlyBeAssignedOnce' },
      });
  });

export const useUserAccessEditor = ({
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
  const scope = useAccessScope();

  const client = useQueryClient();

  const metadata = useCapabilities();
  const authority = useEditorAuthority(initial.userId, 'access.users.manage');
  const form = useForm<UserAccessWrite>({
    resolver: localizedResolver(schema, t),
    defaultValues: initial,
  });

  const [baseline, setBaseline] = React.useState(initial);

  const changes = useRHFFormChanges(form, projectUserAccess);
  const guard = useOptionalUnsavedChanges();

  const stale =
    initial.accessVersion !== baseline.accessVersion ||
    Boolean(targetRevision && targetRevision !== baseline.accessVersion);

  const rows = useFieldArray({ control: form.control, name: 'assignments' });
  useLocalizedFormErrors(form, schema);

  const values = form.watch();

  const assignmentRoles = useQueries({
    queries: values.assignments.map((assignment) => ({
      queryKey: accessKeys.roles(scope.actor, assignment.propertyId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        accessApi.roles(assignment.propertyId, signal),
      enabled:
        !values.isGlobalOwner &&
        uuidSchema.safeParse(assignment.propertyId).success,
    })),
  });

  const unknown = unknownCapabilities(
    (values.isGlobalOwner ? [] : values.assignments).flatMap(
      (assignment, index) => [
        ...assignment.extraCapabilities,
        ...(assignmentRoles[index]?.data?.find(
          (role) => role.id === assignment.roleId,
        )?.capabilities ?? []),
      ],
    ),
    metadata.metadata,
  );

  const feedback = useMutationFeedback(`user:${initial.userId}`);

  const [confirmation, setConfirmation] = React.useState<(() => void) | null>(
    null,
  );

  const self = scope.actor?.id === initial.userId;

  const mutation = useMutation({
    mutationFn: async (input: UserAccessWrite) => {
      await authority.verify();

      // Validate every assignment, including untouched rows, using its own Property roles.
      for (const assignment of input.assignments) {
        // Cached per Property, so rows sharing a Property cost one request.
        const roles = await client.fetchQuery({
          queryKey: accessKeys.roles(scope.actor, assignment.propertyId),
          queryFn: ({ signal }) =>
            accessApi.roles(assignment.propertyId, signal),
        });
        const role = roles.find((item) => item.id === assignment.roleId);
        const problem = membershipProblem(
          role,
          assignment.extraCapabilities,
          [],
          true,
        );
        if (problem)
          throw createApiError('validation', {
            status: 400,
            title: t('common:invalidInformation'),
            fieldErrors: { assignments: [t(problem)] },
          });
      }

      return accessApi.writeUser(initial.userId, input);
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      client.setQueryData(scope.keys.user(initial.userId), result);
      form.reset(result);
      setBaseline(result);
      changes.acceptCommitted(result);
      onCommitted?.(result);
      await feedback.afterSave();
    },
    onError: (error: ApiError) => {
      setConfirmation(null);
      feedback.fail(error);
      applyServerErrors(form, {
        ...error,
        fieldErrors: Object.fromEntries(
          Object.entries(error.fieldErrors).map(([key, messages]) =>
            ['propertyId', 'roleId', 'extraCapabilities'].includes(
              key.charAt(0).toLowerCase() + key.slice(1),
            )
              ? ['assignments', messages]
              : [key, messages],
          ),
        ),
      });
    },
  });

  React.useEffect(() => {
    onBusyChange?.(
      mutation.isPending || feedback.refreshFailed || feedback.isRecovering,
    );

    return () => onBusyChange?.(false);
  }, [
    mutation.isPending,
    feedback.refreshFailed,
    feedback.isRecovering,
    onBusyChange,
  ]);

  React.useEffect(() => {
    if (
      initial.accessVersion !== baseline.accessVersion &&
      !changes.changed &&
      !mutation.isPending
    ) {
      form.reset(initial);
      setBaseline(initial);
      changes.acceptReload(initial);
    }
    // Keep a dirty sibling's baseline until explicit recovery; only pristine data follows reads.
  }, [
    initial,
    baseline.accessVersion,
    changes.changed,
    mutation.isPending,
    form,
    changes,
  ]);

  useDirtyForm(changes.changed, mutation.isPending);

  const cancel = () => {
    const discard = () => {
      form.reset(baseline);
      changes.acceptReload(baseline);
      // Discarding input cannot make a conflicted or uncertain revision current.
      if (
        !['concurrency-conflict', 'unexpected', 'forbidden'].includes(
          feedback.error?.kind ?? '',
        )
      )
        feedback.setError(null);
    };

    if (changes.changed && guard) guard.requestAction(discard);
    else discard();
  };

  const disabled =
    unknown.length > 0 ||
    !active ||
    stale ||
    siblingBusy ||
    self ||
    !scope.global ||
    !scope.canUsers ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    ['forbidden', 'concurrency-conflict', 'unexpected'].includes(
      feedback.error?.kind ?? '',
    ) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || !changes.changed) return;
      feedback.setError(null);

      if (!input.isGlobalOwner) {
        for (const [index, assignment] of input.assignments.entries()) {
          const role = assignmentRoles[index]?.data?.find(
            (item) => item.id === assignment.roleId,
          );
          const problem =
            capabilityProblem(
              assignment.extraCapabilities,
              metadata.metadata,
              undefined,
            ) ??
            (role && !canAssignRole(role, assignment.propertyId)
              ? ('access:selectAValidRoleAtThisProperty' as const)
              : membershipProblem(
                  role,
                  assignment.extraCapabilities,
                  [],
                  true,
                ));

          if (problem) {
            const field = `assignments.${index}.roleId` as const;
            form.setError(field, { type: problem, message: t(problem) });
            reportInvalidForm(
              form,
              {
                assignments: {
                  [index]: {
                    roleId: { type: problem, message: t(problem) },
                  },
                },
              },
              { inlineOnly: true },
              t,
            );

            return;
          }
        }
      }

      const payload: UserAccessWrite = {
        accessVersion: input.accessVersion,
        isGlobalOwner: input.isGlobalOwner,
        assignments: input.isGlobalOwner
          ? []
          : input.assignments.map((item) => ({
              ...item,
              extraCapabilities: [...item.extraCapabilities],
            })),
      };

      const save = () => mutation.mutate(payload);

      setConfirmation(() => save);
    },
    { inlineOnly: true },
    t,
  );

  return {
    scope,
    metadata,
    authority,
    form,
    baseline,
    changes,
    guard,
    stale,
    rows,
    values,
    unknown,
    feedback,
    confirmation,
    setConfirmation,
    self,
    mutation,
    cancel,
    disabled,
    submit,
  };
};
