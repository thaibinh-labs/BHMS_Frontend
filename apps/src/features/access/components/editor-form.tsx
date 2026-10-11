import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { notifyApiError } from '@/components/ui/notifications';
import { getPropertyAccess } from '@/features/properties/api/properties';
import type { ApiError } from '@/lib/api-error';
import { actorQueryKey } from '@/lib/property-context';

import { useAccessScope } from './access-common';

export const useEditorAuthority = (
  target: string,
  capability: string,
  enabled = true,
) => {
  const scope = useAccessScope();
  const client = useQueryClient();
  const [checked, setChecked] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);
  const latest = React.useRef(scope);
  latest.current = scope;
  const verify = React.useCallback(async () => {
    const currentScope = latest.current;
    const actor = await currentScope.revalidateActor();
    const deny = () => {
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Không có quyền thực hiện',
        fieldErrors: {},
      } satisfies ApiError;
    };
    if (!actor || actor.id !== currentScope.actor?.id) return deny();
    if (currentScope.global) {
      if (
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
    const access = await getPropertyAccess(currentScope.propertyId);
    client.setQueryData(
      actorQueryKey(actor, 'property-access', currentScope.propertyId),
      access,
    );
    if (
      latest.current.propertyId !== currentScope.propertyId ||
      access.accessVersion !== actor.accessVersion ||
      !access.effectiveCapabilities.includes(capability)
    )
      return deny();
    return {
      global: actor.hasGlobalPropertyAccess,
      capabilities: access.effectiveCapabilities,
      access,
    };
  }, [capability, client]);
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
          setError(cause as ApiError);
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
      setError(cause as ApiError);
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
    const field = key
      .replace(/\[(\d+)\]/g, '.$1')
      .split('.')
      .map((part) => part.charAt(0).toLowerCase() + part.slice(1))
      .join('.');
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
