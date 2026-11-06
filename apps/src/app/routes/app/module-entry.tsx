import { useMatches } from 'react-router';

import {
  AppRouteMetadata,
  canViewAppRoute,
  getAppRoute,
  getBreadcrumbs,
} from '@/app/route-catalog';
import { PageShell } from '@/components/layouts';
import { ForbiddenState, UnavailableState } from '@/components/states';
import { useTranslate } from '@/lib/i18n/instance';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

type RouteHandle = {
  routeId?: AppRouteMetadata['id'];
};

export const AppRouteGuard = ({
  route,
  isAllowed = true,
}: {
  route: AppRouteMetadata;
  isAllowed?: boolean;
}) => {
  const t = useTranslate();

  if (!isAllowed)
    return (
      <ForbiddenState
        description={t('app:youDoNotHaveTheCapabilityRequiredToAccessValue', {
          v0: route.label,
        })}
      />
    );
  if (route.availability === 'unavailable')
    return (
      <UnavailableState
        description={t('app:valueWillBeAvailableWhenItsAPIContractAndFeature', {
          v0: route.label,
        })}
      />
    );

  return null;
};

const ModuleEntryRoute = () => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = useOptionalPropertyContext();

  const match = [...useMatches()]
    .reverse()
    .find(
      (candidate) => (candidate.handle as RouteHandle | undefined)?.routeId,
    );
  const routeId = (match?.handle as RouteHandle | undefined)?.routeId;
  if (!routeId) return null;
  const route = getAppRoute(routeId, t);

  return (
    <PageShell
      title={route.label}
      breadcrumbs={getBreadcrumbs(route)}
      headingPresentation="compact"
    >
      <p className="text-sm text-muted-foreground">
        {route.propertyScope === 'required'
          ? t('app:propertyScopeRequired')
          : t('app:optionalPropertyScope')}
      </p>
      <AppRouteGuard
        route={route}
        isAllowed={canViewAppRoute(actor, route, context)}
      />
    </PageShell>
  );
};

export default ModuleEntryRoute;
