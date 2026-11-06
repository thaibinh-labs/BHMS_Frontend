import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import { getOnboardingRoles } from '@/features/access/onboarding';
import type { AccessRole } from '@/features/access/onboarding-contracts';
import type { ApiError } from '@/lib/api-error';
import { messageText } from '@/lib/i18n/controlled-errors';
import { useTranslate } from '@/lib/i18n/instance';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy, usersKeys } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import {
  usersApi,
  type CreateUserAccount,
  type UserAccount,
} from '../api/users';
import {
  accessErrors,
  createErrorFields,
  resolveAssignment,
  type DraftAssignment,
  type FormErrors,
} from '../lib/user-create-model';

type Failure = {
  error: ApiError;
  stage: 'preflight' | 'create';
  fields: FormErrors;
};
type Outcome =
  | {
      account: UserAccount;
      failure?: never;
    }
  | {
      account?: never;
      failure: Failure;
    };
type Phase =
  | 'idle'
  | 'checking'
  | 'submitting'
  | 'saved'
  | 'rejected'
  | 'uncertain'
  | 'forbidden';

export const useUserCreateCommand = () => {
  const t = useTranslate();
  const session = useSession();

  const client = useQueryClient();

  const running = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [failure, setFailure] = useState<Failure>();
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'users:create',
    refresh: () =>
      withQueryFeedbackOwner(client, actorRefreshPolicy(session.actor), () =>
        invalidateQueriesAndWait(client, actorRefreshPolicy(session.actor)),
      ),
  });

  useEffect(() => {
    if (retryAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryAt) window.clearInterval(timer);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [retryAt]);

  const retrySeconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  const locked =
    phase === 'uncertain' ||
    phase === 'forbidden' ||
    phase === 'saved' ||
    failure?.error.kind === 'concurrency-conflict';
  const blocked = locked || retrySeconds > 0;
  const busy =
    phase === 'checking' || phase === 'submitting' || phase === 'saved';

  const submit = async (
    input: CreateUserAccount,
    assignments: DraftAssignment[],
    clearSecrets: () => void,
  ): Promise<Outcome | undefined> => {
    if (running.current || blocked) return;
    running.current = true;
    setPhase('checking');
    setFailure(undefined);
    let stage: Failure['stage'] = 'preflight';

    try {
      const current = await session.revalidateActor();
      if (
        !current ||
        current.id !== session.actor?.id ||
        !current.isActive ||
        !current.hasGlobalPropertyAccess ||
        !current.globalCapabilities.includes('access.users.manage')
      )
        throw {
          kind: 'forbidden',
          status: 403,
          title: t('users:noPermissionToCreateAccounts'),
          fieldErrors: {},
        } satisfies ApiError;

      if (!input.access.isGlobalOwner) {
        const lists = await Promise.all(
          assignments.map((row) => getOnboardingRoles(row.propertyId)),
        );
        lists.forEach((roles, index) =>
          client.setQueryData<AccessRole[]>(
            usersKeys.onboardingRoles(
              session.actor,
              assignments[index].propertyId,
            ),
            roles,
          ),
        );
        const fields = accessErrors(
          false,
          assignments.map((row, index) =>
            resolveAssignment(row, lists[index], false, false),
          ),
        );
        if (Object.keys(fields).length)
          throw {
            kind: 'validation',
            status: 400,
            title: t('users:recheckAccessBeforeCreating'),
            fieldErrors: Object.fromEntries(
              Object.entries(fields).map(([key, message]) => [
                key,
                [messageText(message, t)!],
              ]),
            ),
          } satisfies ApiError;
      }

      stage = 'create';
      setPhase('submitting');
      let account: UserAccount;

      try {
        account = await usersApi.create(input);
      } finally {
        clearSecrets();
      }

      // From this point the write is committed. A failed refresh never reopens submission.
      setPhase('saved');
      await feedback.afterSave();

      return { account };
    } catch (cause) {
      const error = normalizeFeedbackError(cause, t);
      const fields = createErrorFields(error.fieldErrors ?? {}, assignments);
      if (error.kind === 'duplicate-conflict')
        fields['profile.loginIdentifier'] = t('users:loginEmailAlreadyExists');
      const next: Failure = { error, stage, fields };
      setFailure(next);
      setPhase(
        stage === 'create' && error.kind === 'unexpected'
          ? 'uncertain'
          : error.kind === 'forbidden'
            ? 'forbidden'
            : 'rejected',
      );

      if (error.status === 429 && error.retryAfterSeconds) {
        setNow(Date.now());
        setRetryAt(Date.now() + error.retryAfterSeconds * 1000);
      }

      if (
        error.kind !== 'unexpected' &&
        !(stage === 'preflight' && error.kind === 'validation')
      )
        notifyApiError(
          error,
          {
            actorId: session.actor?.id,
            resource: 'users:create',
          },
          t,
        );
      if (error.status === 403)
        void session.revalidateActor().catch(() => undefined);

      return { failure: next };
    } finally {
      running.current = false;
    }
  };

  return { phase, failure, retrySeconds, locked, blocked, busy, submit };
};
