import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useAuthorityCheck, useRetryCountdown } from '@/lib/write-command';

import {
  usersApi,
  type CreateUserAccount,
  type UserAccount,
} from '../api/users';
import {
  createErrorFields,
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
  const check = useAuthorityCheck();
  const { retrySeconds, waitFor } = useRetryCountdown();

  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'users:create',
    refresh: () =>
      withQueryFeedbackOwner(client, actorRefreshPolicy(session.actor), () =>
        invalidateQueriesAndWait(client, actorRefreshPolicy(session.actor)),
      ),
  });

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
      await check({
        allows: ({ actor, can }) =>
          actor.hasGlobalPropertyAccess && can('access.users.manage'),
        title: t('users:noPermissionToCreateAccounts'),
      });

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

      waitFor(error);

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
