import type {
  AuditActor,
  AuditDetail,
  AuditFilterOptions,
} from '@/features/audit/api/audit-contracts';
import { fixtureActors } from '@/lib/session/fixture-actors';

import { fixtureIds } from './access-fixtures';

export const auditFixtureNow = '2026-10-22T12:00:00Z';
export const auditInactiveActorId = '60000000-0000-4000-8000-000000000001';
export const auditFixtureActors: AuditActor[] = [
  { id: fixtureActors.Owner.id, displayName: 'Chủ hệ thống', isActive: true },
  {
    id: fixtureActors.Delegate.id,
    displayName: 'Quản trị khu trọ',
    isActive: true,
  },
  { id: auditInactiveActorId, displayName: 'Nguyễn Minh An', isActive: false },
];
/** Synthetic, minimized evidence. These records do not certify server authorization. */
export const auditFixtureDetails: AuditDetail[] = Array.from(
  { length: 7 },
  (_, index) => {
    const unknown = index === 4;
    const system = index === 5;
    return {
      event: {
        id: `50000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
        occurredAtUtc:
          index === 6
            ? '2025-01-01T08:00:00Z'
            : `2026-10-${21 - index}T08:00:00Z`,
        actorKind: system ? 'System' : 'User',
        actorId: system
          ? null
          : index === 2
            ? auditInactiveActorId
            : fixtureActors.Owner.id,
        action: unknown ? 'Historical.CustomAction' : 'Property.Updated',
        resourceType: unknown ? 'HistoricalResource' : 'Property',
        resourceId: index === 3 ? fixtureIds.propertyB : fixtureIds.propertyA,
        propertyId:
          index === 0
            ? null
            : index === 3
              ? fixtureIds.propertyB
              : fixtureIds.propertyA,
        resourceReference: null,
        outcome: index === 2 ? 'Denied' : 'Succeeded',
        reasonCode: index === 2 ? 'insufficient_capability' : null,
        workflowReference:
          index === 1 || index === 3 ? 'synthetic-workflow-1' : null,
      },
      requiredCapability: 'property.manage',
      actor: {
        kind: system ? 'System' : 'User',
        id: system
          ? null
          : index === 2
            ? auditInactiveActorId
            : fixtureActors.Owner.id,
        roles: [{ id: fixtureIds.ownerRole, name: unknown ? '' : 'Owner' }],
        capabilities: unknown ? [] : ['property.manage'],
      },
      changes: [
        {
          name: unknown ? 'HistoricalField' : 'Address',
          before: null,
          after: unknown ? null : 'set',
          isRedacted: unknown,
        },
      ],
      businessReason: unknown ? null : 'Dữ liệu kiểm tra tổng hợp',
      isBusinessReasonRedacted: unknown,
      traceId: `synthetic-audit-${index + 1}`,
      isActorAccessRedacted: unknown,
    };
  },
);
export const auditFixtureOptions: AuditFilterOptions = {
  actions: [
    { code: 'Property.Updated', label: 'Cập nhật khu trọ' },
    { code: 'Historical.CustomAction', label: 'Historical.CustomAction' },
  ],
  resourceTypes: [{ code: 'Property', label: 'Khu trọ' }],
  outcomes: [
    { code: 'Succeeded', label: 'Thành công' },
    { code: 'Denied', label: 'Bị từ chối' },
  ],
  actorKinds: [
    { code: 'User', label: 'Người dùng' },
    { code: 'System', label: 'Hệ thống' },
  ],
};
