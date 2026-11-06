import { useParams } from 'react-router';

import { AuditEventDetail } from '@/features/audit/components/audit-event-detail';
import { AuditWorkspace } from '@/features/audit/components/audit-workspace';

const AuditRoute = () =>
  useParams().eventId ? <AuditEventDetail /> : <AuditWorkspace />;

export default AuditRoute;
