import * as React from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import type { ApiError } from '@/lib/api-error';
import { normalizeFieldPath } from '@/lib/form-feedback';
import type { CurrentActor } from '@/lib/session/session-contract';

import { useAccessScope } from './access-common';

export const useEditorAuthority = (
  target: string,
  capability: string,
  enabled = true,
) => {
  const scope = useAccessScope();
  const [checked, setChecked] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);
  const latest = React.useRef(scope);
  latest.current = scope;
  const verify = React.useCallback(async () => {
    const currentScope = latest.current;
    const deny = () => {
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Không có quyền thực hiện',
        fieldErrors: {},
      } satisfies ApiError;
    };
    const unchanged = (actor: CurrentActor | null) =>
      Boolean(
        actor?.isActive &&
          actor.id === currentScope.actor?.id &&
          latest.current.actor?.id === actor.id &&
          latest.current.actor.accessVersion === actor.accessVersion &&
          latest.current.propertyId === currentScope.propertyId &&
          latest.current.global === currentScope.global &&
          latest.current.context.selection.kind ===
            currentScope.context.selection.kind,
      );
    if (currentScope.global) {
      const actor = await currentScope.revalidateActor();
      if (
        !actor ||
        !unchanged(actor) ||
        !actor.hasGlobalPropertyAccess ||
        !actor.globalCapabilities.includes(capability)
      )
        return deny();
      return {
        global: true,
        capabilities: actor.globalCapabilities,
        access: null,
      };
    }
    if (!currentScope.propertyId) return deny();
    const { actor, access } = await currentScope.context.revalidateAuthority({
      errorScope: 'caller',
    });
    if (
      !unchanged(actor) ||
      !access ||
      access.propertyId !== currentScope.propertyId ||
      access.accessVersion !== actor.accessVersion ||
      !access.effectiveCapabilities.includes(capability)
    )
      return deny();
    return {
      global: actor.hasGlobalPropertyAccess,
      capabilities: access.effectiveCapabilities,
      access,
    };
  }, [capability]);
  React.useEffect(() => {
    let active = true;
    setChecked(false);
    setError(null);
    if (!enabled) return undefined;
    void verify()
      .then(() => {
        if (active) setChecked(true);
      })
      .catch((cause) => {
        if (active) {
          setError(normalizeFeedbackError(cause));
          notifyApiError(cause, {
            actorId: scope.actor?.id,
            resource: `authority:${target}:${scope.propertyId ?? 'global'}`,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [
    target,
    scope.actor?.id,
    scope.actor?.accessVersion,
    scope.propertyId,
    scope.global,
    verify,
    enabled,
  ]);
  const recheck = async () => {
    setChecked(false);
    setError(null);
    try {
      await verify();
      setChecked(true);
      return true;
    } catch (cause) {
      setError(normalizeFeedbackError(cause));
      notifyApiError(cause, {
        actorId: scope.actor?.id,
        resource: `authority:${target}:${scope.propertyId ?? 'global'}`,
      });
      return false;
    }
  };
  return { checked, error, verify, recheck };
};

export const applyServerErrors = <T extends FieldValues>(
  form: UseFormReturn<T>,
  error: ApiError,
) => {
  for (const [key, messages] of Object.entries(error.fieldErrors ?? {})) {
    const field = normalizeFieldPath(key);
    // Map only editable contract fields; arbitrary server paths cannot create form state.
    if (
      !Object.prototype.hasOwnProperty.call(
        form.getValues(),
        field.split('.')[0],
      )
    )
      continue;
    form.setError(field as Path<T>, {
      type: 'server',
      message: messages.join(' '),
    });
  }
};
export { FieldError } from '@/components/ui/form/field-error';
