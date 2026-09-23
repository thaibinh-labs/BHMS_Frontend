import { useMatches } from 'react-router';

import {
  AppRouteMetadata,
  getAppRoute,
  getBreadcrumbs,
} from '@/app/route-catalog';
import { ContentLayout } from '@/components/layouts';
import { Link } from '@/components/ui/link';
import { useSession } from '@/lib/session/session-provider';

type RouteHandle = {
  routeId?: AppRouteMetadata['id'];
};

export const UnavailableRoute = ({ route }: { route: AppRouteMetadata }) => (
  <ContentLayout title={route.label}>
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex gap-2 text-sm text-muted-foreground"
    >
      {getBreadcrumbs(route).map((breadcrumb, index) => (
        <span key={breadcrumb.href}>
          {index > 0 && <span className="mr-2">/</span>}
          <Link to={breadcrumb.href}>{breadcrumb.label}</Link>
        </span>
      ))}
    </nav>
    <section
      aria-labelledby="unavailable-title"
      className="rounded-md border bg-background p-6"
    >
      <h2 id="unavailable-title" className="text-lg font-semibold">
        Chưa sẵn sàng
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Chức năng {route.label} sẽ được mở khi có hợp đồng API và feature gate
        tương ứng.
      </p>
    </section>
  </ContentLayout>
);

export const ForbiddenRoute = ({ route }: { route: AppRouteMetadata }) => (
  <ContentLayout title={route.label}>
    <section
      aria-labelledby="forbidden-title"
      className="rounded-md border border-destructive/40 bg-background p-6"
      role="alert"
    >
      <h2 id="forbidden-title" className="text-lg font-semibold">
        Không có quyền truy cập
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Bạn không có capability cần thiết để truy cập {route.label}.
      </p>
    </section>
  </ContentLayout>
);

export const AppRouteGuard = ({
  route,
  isAllowed = true,
}: {
  route: AppRouteMetadata;
  isAllowed?: boolean;
}) => {
  if (!isAllowed) return <ForbiddenRoute route={route} />;
  if (route.availability === 'unavailable')
    return <UnavailableRoute route={route} />;
  return null;
};

const ModuleEntryRoute = () => {
  const { can } = useSession();
  const match = [...useMatches()].reverse().find((candidate) => {
    const handle = candidate.handle as RouteHandle | undefined;
    return handle?.routeId;
  });
  const routeId = (match?.handle as RouteHandle | undefined)?.routeId;
  if (!routeId) return null;

  const route = getAppRoute(routeId);
  return (
    <AppRouteGuard route={route} isAllowed={can(route.requiredCapability)} />
  );
};

export default ModuleEntryRoute;
