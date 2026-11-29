import { Outlet } from 'react-router';

import { AuditInvestigationProvider } from '@/features/audit/components/audit-investigation';

// The investigation survives moves between the list and an event inside CatalogGuard.
const AuditLayout = () => (
  <AuditInvestigationProvider>
    <Outlet />
  </AuditInvestigationProvider>
);

export default AuditLayout;
