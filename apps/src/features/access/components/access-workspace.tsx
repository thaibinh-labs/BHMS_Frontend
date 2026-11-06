import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';

import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import { notifyApiError } from '@/components/ui/notifications';
import { actorRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';

import { useAccessScope } from '../hooks/use-access-scope';

import { MissingRecord } from './access-common';
import { AccessList } from './access-list';
import { AccessPage } from './access-page';
import { MemberEditor } from './member-editor';
import { RoleEditor } from './role-editor';
import { UserEditor } from './user-editor';

export const AccessWorkspace = () => {
  const { pathname } = useLocation();
  const { context, actor } = useAccessScope();
  const client = useQueryClient();
  if (context.error)
    return (
      <AccessPage width="fluid">
        <ApiErrorState
          error={context.error}
          onRetry={() => {
            void withQueryFeedbackOwner(
              client,
              actorRefreshPolicy(actor),
              async () => {
                await invalidateQueriesAndWait(
                  client,
                  actorRefreshPolicy(actor),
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
      </AccessPage>
    );
  if (context.status === 'empty')
    return (
      <AccessPage width="fluid">
        <EmptyState title="Chưa có khu trọ được phân quyền" />
      </AccessPage>
    );
  if (context.status === 'loading')
    return (
      <AccessPage width="fluid">
        <LoadingState />
      </AccessPage>
    );
  if (/\/access\/users\/[^/]+\/?$/.test(pathname)) return <UserEditor />;
  if (/\/access\/members\/[^/]+\/?$/.test(pathname)) return <MemberEditor />;
  if (/\/access\/roles\/[^/]+\/?$/.test(pathname)) return <RoleEditor />;
  if (/\/access\/?$/.test(pathname)) return <AccessList />;

  return (
    <AccessPage width="fluid">
      <MissingRecord />
    </AccessPage>
  );
};
