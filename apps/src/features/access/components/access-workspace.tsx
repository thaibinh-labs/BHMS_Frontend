import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';

import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import { notifyApiError } from '@/components/ui/notifications';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';

import { AccessFrame, MissingRecord, useAccessScope } from './access-common';
import { AccessList } from './access-list';
import { MemberEditor } from './member-editor';
import { RoleEditor } from './role-editor';
import { UserEditor } from './user-editor';

export const AccessWorkspace = () => {
  const { pathname } = useLocation();
  const { context, actor } = useAccessScope();
  const client = useQueryClient();
  if (context.error)
    return (
      <AccessFrame>
        <ApiErrorState
          error={context.error}
          onRetry={() => {
            void withQueryFeedbackOwner(
              client,
              (query) =>
                query.queryKey[0] === 'actor' &&
                query.queryKey[1] === actor?.id,
              async () => {
                await invalidateQueriesAndWait(
                  client,
                  (query) =>
                    query.queryKey[0] === 'actor' &&
                    query.queryKey[1] === actor?.id,
                );
                await context.revalidate();
              },
            ).catch((error) =>
              notifyApiError(error, {
                actorId: actor?.id,
                resource: 'access:context-retry',
              }),
            );
          }}
        />
      </AccessFrame>
    );
  if (context.status === 'empty')
    return (
      <AccessFrame>
        <EmptyState title="Chưa có khu trọ được phân quyền" />
      </AccessFrame>
    );
  if (context.status === 'loading')
    return (
      <AccessFrame>
        <LoadingState />
      </AccessFrame>
    );
  if (/\/access\/users\/[^/]+\/?$/.test(pathname)) return <UserEditor />;
  if (/\/access\/members\/[^/]+\/?$/.test(pathname)) return <MemberEditor />;
  if (/\/access\/roles\/[^/]+\/?$/.test(pathname)) return <RoleEditor />;
  if (/\/access\/?$/.test(pathname)) return <AccessList />;
  return (
    <AccessFrame>
      <MissingRecord />
    </AccessFrame>
  );
};
