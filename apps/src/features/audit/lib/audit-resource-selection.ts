import type { AuditSummary } from '../api/audit-contracts';

import { auditCurrentIdentityLabel } from './audit-presentation';

export type AuditResourceSelection = {
  type: string;
  id: string;
  currentLabel: string | null;
};

export const auditResourceSelection = (
  events: readonly AuditSummary[],
  type: string,
  id: string,
): AuditResourceSelection => ({
  type,
  id,
  currentLabel:
    events
      .filter(
        (event) => event.resource.type === type && event.resource.id === id,
      )
      .map((event) => auditCurrentIdentityLabel(event.resource.current))
      .find(Boolean) ?? null,
});

export const shortAuditResourceId = (id: string) =>
  id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-8)}` : id;
