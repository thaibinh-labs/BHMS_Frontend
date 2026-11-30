import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import { createApiError, type ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { isUncertainOutcome } from '@/lib/idempotency';
import { useOperationFeedback } from '@/lib/operation-feedback';
import {
  useOptionalPropertyContext,
  type AuthorityRevalidationOptions,
} from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import type { CurrentActor } from '@/lib/session/session-contract';
import { useSession } from '@/lib/session/session-provider';

type QueryPredicate = (query: { queryKey: readonly unknown[] }) => boolean;

/** What the caller holds, read freshly just before a write. */
export type Grant = {
  actor: CurrentActor;
  can: (capability: string) => boolean;
};

export type AuthorityRule = {
  /**
   * Check the selected Property's access instead of the global capabilities. With an `id`,
   * the selection must still be that Property.
   */
  property?: { id?: string } & AuthorityRevalidationOptions;
  allows: (grant: Grant) => boolean;
  /** The forbidden message; the generic one by default. */
  title?: string;
};

/** Re-reads authority before a write and throws a 403 `ApiError` if it no longer allows it. */
export const useAuthorityCheck = () => {
  const t = useTranslate();
  const session = useSession();
  const context = useOptionalPropertyContext();

  return async ({ property, allows, title }: AuthorityRule) => {
    let grant: Grant | null = null;

    if (property) {
      if (!context) throw new Error('A Property check needs PropertyContext');
      const { id, ...options } = property;
      const { actor, access } = await context.revalidateAuthority(options);
      if (!id || access?.propertyId === id)
        grant = {
          actor,
          can: (capability) =>
            Boolean(access?.effectiveCapabilities.includes(capability)),
        };
    } else {
      const actor = await session.revalidateActor();
      if (actor)
        grant = {
          actor,
          can: (capability) => actor.globalCapabilities.includes(capability),
        };
    }

    if (
      !grant ||
      !grant.actor.isActive ||
      grant.actor.id !== session.actor?.id ||
      !allows(grant)
    )
      throw createApiError('forbidden', {
        status: 403,
        title: title ?? t('common:actionNotPermitted'),
      });
  };
};

/** Seconds left before a rate-limited write may be sent again. */
export const useRetryCountdown = () => {
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (retryAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryAt) window.clearInterval(timer);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [retryAt]);

  return {
    retrySeconds: Math.max(0, Math.ceil((retryAt - now) / 1000)),
    /** Starts the wait a 429 asks for; other failures are ignored. */
    waitFor: (error: ApiError) => {
      if (error.status !== 429 || !error.retryAfterSeconds) return;
      const time = Date.now();
      setNow(time);
      setRetryAt(time + error.retryAfterSeconds * 1000);
    },
  };
};

export type WritePhase =
  | 'idle'
  | 'submitting'
  | 'saved'
  | 'rejected'
  | 'uncertain'
  | 'forbidden';

export type WriteOutcome<T> =
  | { result: T; error?: never }
  | { result?: never; error: ApiError };

export type WriteOptions = {
  /**
   * A create sent with an Idempotency-Key: an unknown outcome locks the command until
   * `resend` repeats it, and a 429 starts a countdown.
   */
  idempotent?: boolean;
  /** Return to `idle` after a save, for pages that write again and again. */
  repeatable?: boolean;
  /** Queries the refresh must leave alone, such as a record that is no longer readable. */
  exclude?: QueryPredicate;
};

/**
 * One write at a time with a fresh authority check, a refresh of the module's queries after
 * a committed write, and failure classification. A committed write stays saved even if the
 * refresh fails. Failures whose kind is in `quiet` are shown in place by the caller; the
 * rest get a notification.
 */
export const useWriteCommand = ({
  resource,
  refreshPolicy,
  quiet = ['validation'],
}: {
  resource: string;
  refreshPolicy: QueryPredicate;
  quiet?: readonly ApiError['kind'][];
}) => {
  const t = useTranslate();
  const session = useSession();
  const client = useQueryClient();
  const check = useAuthorityCheck();
  const countdown = useRetryCountdown();

  const running = useRef(false);
  const exclude = useRef<QueryPredicate>();
  const pending = useRef<() => Promise<unknown>>();
  const [phase, setPhase] = useState<WritePhase>('idle');
  const [error, setError] = useState<ApiError>();

  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource,
    refresh: () =>
      withQueryFeedbackOwner(client, refreshPolicy, () =>
        invalidateQueriesAndWait(
          client,
          (query) => refreshPolicy(query) && !exclude.current?.(query),
        ),
      ),
  });

  const send = async <T>(
    rule: AuthorityRule,
    work: () => Promise<T>,
    options: WriteOptions,
  ): Promise<WriteOutcome<T> | undefined> => {
    if (running.current) return;
    running.current = true;
    exclude.current = options.exclude;
    setPhase('submitting');
    setError(undefined);
    let sent = false;

    try {
      await check(rule);
      sent = true;
      if (options.idempotent) pending.current = () => send(rule, work, options);
      const result = await work();

      pending.current = undefined;
      setPhase('saved');
      await feedback.afterSave();
      if (options.repeatable) setPhase('idle');

      return { result };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      const uncertain =
        sent && Boolean(options.idempotent) && isUncertainOutcome(failure);
      setError(failure);
      setPhase(
        uncertain
          ? 'uncertain'
          : failure.kind === 'forbidden'
            ? 'forbidden'
            : 'rejected',
      );
      if (!uncertain) pending.current = undefined;
      if (options.idempotent) countdown.waitFor(failure);
      if (!uncertain && !quiet.includes(failure.kind))
        notifyApiError(failure, { actorId: session.actor?.id, resource }, t);

      return { error: failure };
    } finally {
      running.current = false;
    }
  };

  const locked =
    phase === 'uncertain' || phase === 'forbidden' || phase === 'saved';
  const blocked = locked || countdown.retrySeconds > 0;

  return {
    phase,
    error,
    retrySeconds: countdown.retrySeconds,
    locked,
    blocked,
    busy: phase === 'submitting' || phase === 'saved',
    forbidden: phase === 'forbidden',
    /** A new write. Ignored while one runs, after a save, or while locked or rate-limited. */
    run: <T>(
      rule: AuthorityRule,
      work: () => Promise<T>,
      options: WriteOptions = {},
    ) => (blocked ? Promise.resolve(undefined) : send(rule, work, options)),
    /** Repeats the create whose outcome is unknown, with the same body and key. */
    resend: <T>() =>
      (phase === 'uncertain' && pending.current
        ? pending.current()
        : Promise.resolve(undefined)) as Promise<WriteOutcome<T> | undefined>,
    /** A failed attempt can be tried again after the user changes something. */
    reset: () => {
      // Functional updates, because a caller may hold this object from an earlier render.
      setPhase((current) => (current === 'rejected' ? 'idle' : current));
      setError(undefined);
    },
    /** Ends a saved write, so the next one can run on the same mount. */
    settle: () =>
      setPhase((current) => (current === 'saved' ? 'idle' : current)),
  };
};
