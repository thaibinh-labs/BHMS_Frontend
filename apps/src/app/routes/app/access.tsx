import { AccessWorkspace } from '@/features/access/components/access-workspace';

import { AdministrationRoute } from './administration-route';

const AccessRoute = () => (
  <AdministrationRoute routeId="access">
    <AccessWorkspace />
  </AdministrationRoute>
);

export default AccessRoute;
