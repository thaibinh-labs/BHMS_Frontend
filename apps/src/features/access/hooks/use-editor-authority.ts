import * as React from 'react';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import type { CurrentActor } from '@/lib/session/session-contract';

import { useAccessScope } from './use-access-scope';

export const useEditorAuthority = (
  target: string,
  capability: string,
  enabled = true,
) => {
  const t = useTranslate();

  const currentTranslate = React.useRef(t);

  currentTranslate.current = t;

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
        title: currentTranslate.current('common:actionNotPermitted'),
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
          setError(normalizeFeedbackError(cause, currentTranslate.current));
          notifyApiError(
            cause,
            {
              actorId: scope.actor?.id,
              resource: `authority:${target}:${scope.propertyId ?? 'global'}`,
            },
            currentTranslate.current,
          );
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
      setError(normalizeFeedbackError(cause, t));
      notifyApiError(
        cause,
        {
          actorId: scope.actor?.id,
          resource: `authority:${target}:${scope.propertyId ?? 'global'}`,
        },
        t,
      );

      return false;
    }
  };

  return { checked, error, verify, recheck };
};
