import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { normalizeFeedbackError } from '@/components/ui/notifications';
import { getPropertyAccess } from '@/features/access/authority-reads';
import {
  getProperty,
  getProperties,
} from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import type { CapabilityKey } from '@/lib/capabilities';
import { useTranslate } from '@/lib/i18n/instance';
import {
  PropertyContext,
  type PropertyContextAccess,
  type AuthorityRevalidationOptions,
  type PropertyContextValue,
  type PropertySelection,
  rememberedPropertyKey,
} from '@/lib/property-context';
import { propertyQueryPolicy } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { propertyScopeSwitchHref } from './property-scope-navigation';
import {
  resolvePropertySelection,
  type RememberedCheck,
} from './property-selection';
import { isUsersRoute } from './route-catalog';

export const PropertyContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const t = useTranslate();
  const { actor, revalidateActor } = useSession();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const client = useQueryClient();

  const guard = useOptionalUnsavedChanges();

  const [validating, setValidating] = React.useState(false);
  const [revalidationError, setRevalidationError] = React.useState<{
    scope: string;
    error: ApiError;
  } | null>(null);
  const attemptedRevisionRefresh = React.useRef<string | null>(null);

  const globalUsers = isUsersRoute(location.pathname);

  const management = React.useMemo(
    () => propertyRouteContext(location.pathname, location.search),
    [location.pathname, location.search],
  );

  const detached =
    management.kind === 'directory' || management.kind === 'create';
  const selection: PropertySelection = detached
    ? { kind: 'none' }
    : management.kind === 'invalid'
      ? { kind: 'invalid' }
      : management.kind === 'selected'
        ? management.canonical
          ? { kind: 'property', propertyId: management.propertyId }
          : { kind: 'none' }
        : globalUsers
          ? actor?.hasGlobalPropertyAccess
            ? { kind: 'all' }
            : { kind: 'none' }
          : params.has('scope')
            ? params.get('scope') === 'all' &&
              !params.has('propertyId') &&
              actor?.hasGlobalPropertyAccess
              ? { kind: 'all' }
              : { kind: 'invalid' }
            : params.has('propertyId')
              ? uuidSchema.safeParse(params.get('propertyId')).success
                ? { kind: 'property', propertyId: params.get('propertyId')! }
                : { kind: 'invalid' }
              : { kind: 'none' };
  const id = selection.kind === 'property' ? selection.propertyId : null;
  // Recompute the object only when the selection actually changes.
  const stableSelection = React.useMemo(
    () => selection,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- kind and id fully describe a selection.
    [selection.kind, id],
  );

  const discovery = useQuery({
    queryKey: propertyKeys.properties(actor, { page: 1, pageSize: 20 }),
    queryFn: ({ signal }) => getProperties({ page: 1, pageSize: 20 }, signal),
    enabled: Boolean(actor && !globalUsers && management.kind === 'other'),
  });
  const property = useQuery({
    queryKey: propertyKeys.property(actor, id),
    queryFn: ({ signal }) => getProperty(id!, signal),
    enabled: Boolean(actor && id),
  });
  const access = useQuery({
    queryKey: propertyKeys.access(actor, id),
    queryFn: ({ signal }) => getPropertyAccess(id!, signal),
    enabled: Boolean(actor && id),
    staleTime: 0,
  });

  const storageKey = actor ? rememberedPropertyKey(actor.id) : null;

  React.useEffect(() => {
    if (management.kind === 'other' || management.kind === 'invalid') return;
    if (management.kind === 'selected' && management.canonical) return;
    if (
      detached &&
      !params.has('propertyId') &&
      !params.has('scope') &&
      !params.has('buildingId') &&
      !params.has('floorId')
    )
      return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);

        if (
          !(management.kind === 'selected' && management.target === 'room-list')
        ) {
          next.delete('buildingId');
          next.delete('floorId');
        }

        next.delete('scope');
        next.delete('propertyId');
        if (management.kind === 'selected')
          next.set('propertyId', management.propertyId);

        return next;
      },
      { replace: true },
    );
  }, [management, detached, params, setParams]);

  React.useEffect(() => {
    if (!globalUsers || !actor?.hasGlobalPropertyAccess) return;
    if (params.get('scope') === 'all' && !params.has('propertyId')) return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('propertyId');
        next.set('scope', 'all');

        return next;
      },
      { replace: true },
    );
  }, [globalUsers, actor?.hasGlobalPropertyAccess, params, setParams]);

  const needsSelection =
    !globalUsers &&
    management.kind === 'other' &&
    selection.kind === 'none' &&
    Boolean(actor);

  React.useEffect(() => {
    if (!needsSelection || !actor?.hasGlobalPropertyAccess) return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set('scope', 'all');

        return next;
      },
      { replace: true },
    );
  }, [needsSelection, actor?.hasGlobalPropertyAccess, setParams]);

  // Without global access, reopen the remembered Property while it's still readable.
  const needsRestore = needsSelection && !actor?.hasGlobalPropertyAccess;
  let remembered: string | null = null;

  try {
    const stored = storageKey ? sessionStorage.getItem(storageKey) : null;
    if (uuidSchema.safeParse(stored).success) remembered = stored;
  } catch {
    /* Storage is optional. */
  }

  const checkRemembered = needsRestore && remembered !== null;
  const rememberedProperty = useQuery({
    queryKey: propertyKeys.property(actor, remembered),
    queryFn: ({ signal }) => getProperty(remembered!, signal),
    enabled: checkRemembered,
    meta: { feedback: 'silent' },
    retry: false,
    staleTime: 0,
  });
  const rememberedAccess = useQuery({
    queryKey: propertyKeys.access(actor, remembered),
    queryFn: ({ signal }) => getPropertyAccess(remembered!, signal),
    enabled: checkRemembered,
    meta: { feedback: 'silent' },
    retry: false,
    staleTime: 0,
  });
  const rememberedCheck: RememberedCheck = !checkRemembered
    ? 'none'
    : rememberedProperty.isError || rememberedAccess.isError
      ? 'revoked'
      : rememberedProperty.isSuccess && rememberedAccess.isSuccess
        ? 'available'
        : 'pending';
  const restored =
    needsRestore && discovery.data
      ? resolvePropertySelection({
          discovered: discovery.data.items,
          remembered,
          rememberedCheck,
        })
      : undefined;

  React.useEffect(() => {
    if (!restored) return;
    setParams(
      (current) => {
        if (current.has('propertyId') || current.has('scope')) return current;
        const next = new URLSearchParams(current);
        next.set('propertyId', restored);

        return next;
      },
      { replace: true },
    );
  }, [restored, setParams]);

  React.useEffect(() => {
    if (!storageKey || !id || !property.data || !access.data) return;

    try {
      sessionStorage.setItem(storageKey, id);
    } catch {
      /* Storage is optional. */
    }
  }, [storageKey, id, property.data, access.data]);

  const previous = React.useRef(id);

  React.useEffect(() => {
    const oldId = previous.current;
    previous.current = id;
    if (oldId && oldId !== id)
      void client.cancelQueries({
        predicate: propertyQueryPolicy(actor, oldId),
      });
  }, [id, actor, client]);

  React.useEffect(() => {
    if (
      !access.data ||
      !actor ||
      access.data.accessVersion === actor.accessVersion
    )
      return;
    const mismatch = `${actor.id}:${id}:${actor.accessVersion}:${access.data.accessVersion}`;
    if (attemptedRevisionRefresh.current === mismatch) return;
    attemptedRevisionRefresh.current = mismatch;
    void revalidateActor().catch(() => undefined);
  }, [access.data, actor, id, revalidateActor]);

  const validatedAccess =
    access.data?.propertyId === id &&
    access.data.accessVersion === actor?.accessVersion
      ? access.data
      : null;
  const invalidError = React.useMemo<ApiError>(
    () => ({
      kind: 'not-found',
      status: 404,
      title: t('app:invalidScope'),
      fieldErrors: {},
    }),
    [t],
  );
  const scopeIdentity = `${actor?.id}:${id}`;
  const error =
    (revalidationError?.scope === scopeIdentity
      ? revalidationError.error
      : null) ??
    (selection.kind === 'invalid'
      ? invalidError
      : ((id
          ? property.error ?? access.error
          : selection.kind === 'none'
            ? discovery.error
            : null) as ApiError | null));
  const status = error
    ? 'error'
    : detached || selection.kind === 'all'
      ? 'ready'
      : selection.kind === 'none' && discovery.data?.items.length === 0
        ? 'empty'
        : validatedAccess && property.data
          ? 'ready'
          : 'loading';
  const contextSearch = id
    ? `?propertyId=${id}`
    : selection.kind === 'all'
      ? '?scope=all'
      : '';
  let navigationSearch = contextSearch;

  if ((globalUsers || detached) && storageKey) {
    try {
      const remembered = sessionStorage.getItem(storageKey);
      if (uuidSchema.safeParse(remembered).success)
        navigationSearch = `?propertyId=${remembered}`;
    } catch {
      /* Remembered scope is optional and validated on the destination route. */
    }
  }

  const switchTo = (nextId: string | null) => {
    if (
      (!nextId && !actor?.hasGlobalPropertyAccess) ||
      (nextId && !uuidSchema.safeParse(nextId).success)
    )
      return;

    const apply = () => {
      navigate(propertyScopeSwitchHref(location, nextId, t));
    };

    if (guard) guard.requestAction(apply);
    else apply();
  };

  const liveScope = React.useRef({ actor, id, kind: selection.kind });

  liveScope.current = { actor, id, kind: selection.kind };

  const authorityRequests = React.useRef(0);

  const revalidateAuthority = async ({
    errorScope = 'context',
  }: AuthorityRevalidationOptions = {}) => {
    const captured = liveScope.current;

    const unchanged = () =>
      liveScope.current.actor?.id === captured.actor?.id &&
      liveScope.current.id === captured.id &&
      liveScope.current.kind === captured.kind;

    const reject = () => {
      throw new Error('Session or Property authority changed.');
    };

    authorityRequests.current += 1;
    setValidating(true);

    try {
      const current = await revalidateActor();
      if (
        !current ||
        !current.isActive ||
        current.id !== captured.actor?.id ||
        !unchanged()
      )
        return reject();

      if (!captured.id) {
        setRevalidationError(null);

        return { actor: current, access: null };
      }

      // A command authority failure belongs to its editor, not the observed
      // context query: keep mounted drafts and adopt only validated authority.
      const fresh = await getPropertyAccess(captured.id);
      if (
        !unchanged() ||
        fresh.propertyId !== captured.id ||
        fresh.accessVersion !== current.accessVersion ||
        liveScope.current.actor?.accessVersion !== current.accessVersion
      )
        return reject();
      client.setQueryData(propertyKeys.access(current, captured.id), fresh);
      setRevalidationError(null);

      return { actor: current, access: fresh };
    } catch (cause) {
      if (errorScope === 'context' && unchanged())
        setRevalidationError({
          scope: scopeIdentity,
          error: normalizeFeedbackError(cause, t),
        });
      throw cause;
    } finally {
      authorityRequests.current -= 1;
      setValidating(authorityRequests.current > 0);
    }
  };

  // Consumers get stable functions that always run the latest closure.
  const latest = React.useRef({ switchTo, revalidateAuthority });
  latest.current = { switchTo, revalidateAuthority };
  const stableSwitchTo = React.useCallback(
    (nextId: string | null) => latest.current.switchTo(nextId),
    [],
  );
  const stableRevalidateAuthority = React.useCallback(
    (options?: AuthorityRevalidationOptions) =>
      latest.current.revalidateAuthority(options),
    [],
  );
  const revalidate = React.useCallback(
    async (): Promise<PropertyContextAccess | null> =>
      (await latest.current.revalidateAuthority()).access,
    [],
  );

  const usesGlobalCapabilities =
    selection.kind === 'all' ||
    Boolean(detached && actor?.hasGlobalPropertyAccess);
  const can = React.useCallback(
    (capability: CapabilityKey) =>
      status === 'ready' &&
      (usesGlobalCapabilities
        ? Boolean(
            actor?.hasGlobalPropertyAccess &&
              actor.globalCapabilities.includes(capability),
          )
        : Boolean(validatedAccess?.effectiveCapabilities.includes(capability))),
    [status, usesGlobalCapabilities, actor, validatedAccess],
  );
  const isValidating = validating || access.isFetching;
  const value = React.useMemo<PropertyContextValue>(
    () => ({
      selection: stableSelection,
      status,
      property: property.data ?? null,
      access: validatedAccess,
      error: error ?? null,
      contextSearch,
      navigationSearch,
      switchTo: stableSwitchTo,
      revalidate,
      revalidateAuthority: stableRevalidateAuthority,
      isValidating,
      can,
    }),
    [
      stableSelection,
      status,
      property.data,
      validatedAccess,
      error,
      contextSearch,
      navigationSearch,
      stableSwitchTo,
      revalidate,
      stableRevalidateAuthority,
      isValidating,
      can,
    ],
  );

  return (
    <PropertyContext.Provider value={value}>
      {children}
    </PropertyContext.Provider>
  );
};
