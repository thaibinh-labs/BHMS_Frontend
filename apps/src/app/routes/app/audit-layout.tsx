import { Outlet } from 'react-router';

import { AuditInvestigationProvider } from '@/features/audit/components/audit-investigation';

import { AdministrationRoute } from './administration-route';

const AuditLayout = () => (
  <AdministrationRoute routeId="audit">
    <AuditInvestigationProvider>
      <Outlet />
    </AuditInvestigationProvider>
  </AdministrationRoute>
);

export default AuditLayout;
