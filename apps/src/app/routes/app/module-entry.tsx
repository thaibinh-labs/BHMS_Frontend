import { useMatches } from 'react-router';

import {
  AppRouteMetadata,
  canViewAppRoute,
  getAppRoute,
  getBreadcrumbs,
} from '@/app/route-catalog';
import { PageShell } from '@/components/layouts';
import { ForbiddenState, UnavailableState } from '@/components/states';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

type RouteHandle = { routeId?: AppRouteMetadata['id'] };

export const AppRouteGuard = ({
  route,
  isAllowed = true,
}: {
  route: AppRouteMetadata;
  isAllowed?: boolean;
}) => {
  if (!isAllowed)
    return (
      <ForbiddenState
        description={`Bạn không có capability cần thiết để truy cập ${route.label}.`}
      />
    );
  if (route.availability === 'unavailable')
    return (
      <UnavailableState
        description={`Chức năng ${route.label} sẽ được mở khi có hợp đồng API và feature gate tương ứng.`}
      />
    );

  return null;
};

const ModuleEntryRoute = () => {
  const { actor } = useSession();
  const context = useOptionalPropertyContext();
  const match = [...useMatches()]
    .reverse()
    .find(
      (candidate) => (candidate.handle as RouteHandle | undefined)?.routeId,
    );
  const routeId = (match?.handle as RouteHandle | undefined)?.routeId;
  if (!routeId) return null;
  const route = getAppRoute(routeId);

  return (
    <PageShell
      title={route.label}
      breadcrumbs={getBreadcrumbs(route)}
      headingPresentation="compact"
    >
      <p className="text-sm text-muted-foreground">
        {route.propertyScope === 'required'
          ? 'Yêu cầu phạm vi khu trọ'
          : 'Phạm vi khu trọ tùy chọn'}
      </p>
      <AppRouteGuard
        route={route}
        isAllowed={canViewAppRoute(actor, route, context)}
      />
    </PageShell>
  );
};

export default ModuleEntryRoute;
