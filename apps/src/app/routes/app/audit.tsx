import { getAppRoute, getBreadcrumbs } from '@/app/route-catalog';
import { PageContainer } from '@/components/layouts';
import { AuditUnavailable } from '@/features/audit/components/audit-unavailable';

import { AdministrationRoute } from './administration-route';

const AuditRoute = () => (
  <AdministrationRoute routeId="audit">
    <PageContainer breadcrumbs={getBreadcrumbs(getAppRoute('audit'))}>
      <AuditUnavailable />
    </PageContainer>
  </AdministrationRoute>
);
export default AuditRoute;
