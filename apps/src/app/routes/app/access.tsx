import { getAppRoute, getBreadcrumbs } from '@/app/route-catalog';
import { Breadcrumb4 } from '@/components/ui/breadcrumb/breadcrumb4';
import { AccessWorkspace } from '@/features/access/components/access-workspace';

import { AdministrationRoute } from './administration-route';

const AccessRoute = () => (
  <AdministrationRoute routeId="access">
    <div className="px-content pt-6">
      <Breadcrumb4 items={getBreadcrumbs(getAppRoute('access'))} />
    </div>
    <AccessWorkspace />
  </AdministrationRoute>
);
export default AccessRoute;
