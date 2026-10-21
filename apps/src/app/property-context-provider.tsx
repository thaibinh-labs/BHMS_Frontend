import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { normalizeFeedbackError } from '@/components/ui/notifications';
import {
  getProperties,
  getProperty,
  getPropertyAccess,
} from '@/features/properties/api/properties';
import {
  propertyHref,
  propertyRouteContext,
} from '@/features/properties/lib/property-navigation';
import { uuidSchema, type PropertyAccess } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import {
  PropertyContext,
  type AuthorityRevalidationOptions,
  type PropertySelection,
} from '@/lib/property-context';
import {
  actorQueryParts,
  actorRefreshPolicy,
  hierarchyKeys,
} from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { isUsersRoute } from './route-catalog';

export const PropertyContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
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
  const discovery = useQuery({
    queryKey: hierarchyKeys.properties(actor, { page: 1, pageSize: 20 }),
    queryFn: ({ signal }) => getProperties({ page: 1, pageSize: 20 }, signal),
    enabled: Boolean(actor && !globalUsers && management.kind === 'other'),
  });
  const property = useQuery({
    queryKey: hierarchyKeys.property(actor, id),
    queryFn: ({ signal }) => getProperty(id!, signal),
    enabled: Boolean(actor && id),
  });
  const access = useQuery({
    queryKey: hierarchyKeys.access(actor, id),
    queryFn: ({ signal }) => getPropertyAccess(id!, signal),
    enabled: Boolean(actor && id),
    staleTime: 0,
  });
  const storageKey = actor ? `bhms.property.${actor.id}` : null;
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
        next.delete('buildingId');
        next.delete('floorId');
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
  React.useEffect(() => {
    if (
      globalUsers ||
      management.kind !== 'other' ||
      selection.kind !== 'none' ||
      !actor
    )
      return;
    if (actor.hasGlobalPropertyAccess) {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('scope', 'all');
          return next;
        },
        { replace: true },
      );
      return;
    }
    if (!discovery.data) return;
    let cancelled = false;
    const restoreSelection = async () => {
      let remembered: string | null = null;
      try {
        remembered = sessionStorage.getItem(storageKey!);
      } catch {
        /* Storage is optional. */
      }
      let restored = discovery.data.items[0]?.id;
      if (uuidSchema.safeParse(remembered).success) {
        try {
          await Promise.all([
            client.fetchQuery({
              queryKey: hierarchyKeys.property(actor, remembered),
              meta: { feedback: 'silent' },
              queryFn: ({ signal }) => getProperty(remembered!, signal),
              staleTime: 0,
            }),
            client.fetchQuery({
              queryKey: hierarchyKeys.access(actor, remembered),
              meta: { feedback: 'silent' },
              queryFn: ({ signal }) => getPropertyAccess(remembered!, signal),
              staleTime: 0,
            }),
          ]);
          restored = remembered!;
        } catch {
          /* A revoked remembered choice falls back to server discovery. */
        }
      }
      if (cancelled || !restored) return;
      setParams(
        (current) => {
          if (current.has('propertyId') || current.has('scope')) return current;
          const next = new URLSearchParams(current);
          next.set('propertyId', restored!);
          return next;
        },
        { replace: true },
      );
    };
    void restoreSelection();
    return () => {
      cancelled = true;
    };
  }, [
    globalUsers,
    management.kind,
    selection.kind,
    actor,
    discovery.data,
    storageKey,
    setParams,
    client,
  ]);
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
        predicate: (query) =>
          actorRefreshPolicy(actor)(query) &&
          actorQueryParts(query).parentId === oldId,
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
  const invalidError: ApiError = {
    kind: 'not-found',
    status: 404,
    title: 'Phạm vi không hợp lệ',
    fieldErrors: {},
  };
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
      if (management.kind !== 'other') {
        navigate(nextId ? propertyHref(nextId) : '/app/properties');
        return;
      }
      const next = new URLSearchParams(location.search);
      [
        'scope',
        'propertyId',
        'page',
        'q',
        'tab',
        'returnTo',
        'buildingId',
        'floorId',
        'status',
        'pageSize',
      ].forEach((key) => next.delete(key));
      if (nextId) next.set('propertyId', nextId);
      else next.set('scope', 'all');
      const path = location.pathname.startsWith('/app/access/')
        ? '/app/access'
        : location.pathname;
      navigate(`${path}?${next.toString()}`);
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
      client.setQueryData(hierarchyKeys.access(current, captured.id), fresh);
      setRevalidationError(null);
      return { actor: current, access: fresh };
    } catch (cause) {
      if (errorScope === 'context' && unchanged())
        setRevalidationError({
          scope: scopeIdentity,
          error: normalizeFeedbackError(cause),
        });
      throw cause;
    } finally {
      authorityRequests.current -= 1;
      setValidating(authorityRequests.current > 0);
    }
  };
  const revalidate = async (): Promise<PropertyAccess | null> =>
    (await revalidateAuthority()).access;
  return (
    <PropertyContext.Provider
      value={{
        selection,
        status,
        property: property.data ?? null,
        access: validatedAccess,
        error: error ?? null,
        contextSearch,
        navigationSearch,
        switchTo,
        revalidate,
        revalidateAuthority,
        isValidating: validating || access.isFetching,
        can: (capability) =>
          status === 'ready' &&
          (selection.kind === 'all' ||
          (detached && actor?.hasGlobalPropertyAccess)
            ? Boolean(
                actor?.hasGlobalPropertyAccess &&
                  actor.globalCapabilities.includes(capability),
              )
            : Boolean(
                validatedAccess?.effectiveCapabilities.includes(capability),
              )),
      }}
    >
      {children}
    </PropertyContext.Provider>
  );
};
