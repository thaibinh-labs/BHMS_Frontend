import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  canViewAppRoute,
  getAppRoute,
  getBreadcrumbs,
} from '@/app/route-catalog';
import { PageContainer, PageShell } from '@/components/layouts';
import {
  ApiErrorState,
  EmptyState,
  ForbiddenState,
  LoadingState,
} from '@/components/states';
import { notifyApiError } from '@/components/ui/notifications';
import { usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

/** Availability never bypasses administration authorization. */
export const AdministrationRoute = ({
  routeId,
  children,
}: {
  routeId: 'users' | 'access' | 'audit';
  children: ReactNode;
}) => {
  const route = getAppRoute(routeId);
  const { actor, status } = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();
  const retryContext = () => {
    const predicate = (query: { queryKey: readonly unknown[] }) =>
      query.queryKey[0] === 'actor' && query.queryKey[1] === actor?.id;
    void withQueryFeedbackOwner(client, predicate, async () => {
      const results = await Promise.allSettled([
        invalidateQueriesAndWait(client, predicate),
        context.revalidate(),
      ]);
      const failed = results.find((result) => result.status === 'rejected');
      if (failed?.status === 'rejected') throw failed.reason;
    }).catch((error) =>
      notifyApiError(error, {
        actorId: actor?.id,
        resource: `${routeId}:context`,
      }),
    );
  };
  let state: ReactNode;
  if (status === 'loading') state = <LoadingState />;
  else if (!actor?.isActive) state = <ForbiddenState />;
  else if (route.authorization !== 'global' && context.error) {
    state = <ApiErrorState error={context.error} onRetry={retryContext} />;
  } else if (route.authorization !== 'global' && context.status === 'empty') {
    state = <EmptyState title="Chưa có khu trọ được phân quyền" />;
  } else if (route.authorization !== 'global' && context.status !== 'ready') {
    state = <LoadingState />;
  } else if (!canViewAppRoute(actor, route, context))
    state = <ForbiddenState />;
  else return <>{children}</>;

  if (routeId === 'users' || routeId === 'access')
    return (
      <PageShell
        title={route.label}
        breadcrumbs={[{ label: 'BHMS', href: '/app' }, { label: route.label }]}
      >
        {state}
      </PageShell>
    );
  return (
    <PageContainer breadcrumbs={getBreadcrumbs(route)}>{state}</PageContainer>
  );
};
