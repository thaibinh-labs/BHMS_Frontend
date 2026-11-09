import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Outlet } from 'react-router';

import {
  canViewAppRoute,
  getAppRoute,
  getBreadcrumbs,
  type AppRouteMetadata,
} from '@/app/route-catalog';
import { PageShell } from '@/components/layouts';
import {
  ApiErrorState,
  EmptyState,
  ForbiddenState,
  LoadingState,
} from '@/components/states';
import { notifyApiError } from '@/components/ui/notifications';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { actorRefreshPolicy } from '@/lib/query-keys';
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
  routeId: AppRouteMetadata['id'];
  children: ReactNode;
}) => {
  const t = useTranslate();

  const route = getAppRoute(routeId, t);

  const { actor, status } = useSession();
  const context = usePropertyContext();

  const client = useQueryClient();

  const retryContext = () => {
    const predicate = actorRefreshPolicy(actor);
    void withQueryFeedbackOwner(client, predicate, async () => {
      const results = await Promise.allSettled([
        invalidateQueriesAndWait(client, predicate),
        context.revalidate(),
      ]);
      const failed = results.find((result) => result.status === 'rejected');
      if (failed?.status === 'rejected') throw failed.reason;
    }).catch((error) =>
      notifyApiError(
        error,
        {
          actorId: actor?.id,
          resource: `${routeId}:context`,
        },
        t,
      ),
    );
  };

  let state: ReactNode;
  if (status === 'loading') state = <LoadingState />;
  else if (!actor?.isActive) state = <ForbiddenState />;
  else if (route.authorization !== 'global' && context.error) {
    state = <ApiErrorState error={context.error} onRetry={retryContext} />;
  } else if (route.authorization !== 'global' && context.status === 'empty') {
    state = <EmptyState title={t('common:noAssignedProperties')} />;
  } else if (route.authorization !== 'global' && context.status !== 'ready') {
    state = <LoadingState />;
  } else if (!canViewAppRoute(actor, route, context))
    state = <ForbiddenState />;
  else return <>{children}</>;

  return (
    <PageShell title={route.label} breadcrumbs={getBreadcrumbs(route)}>
      {state}
    </PageShell>
  );
};

/** The router wraps every available catalog route in this guard. */
export const CatalogGuard = ({
  routeId,
}: {
  routeId: AppRouteMetadata['id'];
}) => (
  <AdministrationRoute routeId={routeId}>
    <Outlet />
  </AdministrationRoute>
);
