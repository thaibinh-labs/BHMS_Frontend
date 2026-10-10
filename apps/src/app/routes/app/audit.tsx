import { getAppRoute, getBreadcrumbs } from '@/app/route-catalog';
import { PageShell } from '@/components/layouts';
import { AuditUnavailable } from '@/features/audit/components/audit-unavailable';

import { AdministrationRoute } from './administration-route';

const AuditRoute = () => (
  <AdministrationRoute routeId="audit">
    <PageShell
      title={getAppRoute('audit').label}
      breadcrumbs={getBreadcrumbs(getAppRoute('audit'))}
      headingPresentation="compact"
    >
      <AuditUnavailable />
    </PageShell>
  </AdministrationRoute>
);
export default AuditRoute;
