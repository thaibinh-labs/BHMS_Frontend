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
    id: fixtureActors.Manager.id,
    displayName: 'Quản lý khu trọ',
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
    const propertyId =
      index === 0
        ? null
        : index === 3
          ? fixtureIds.propertyB
          : fixtureIds.propertyA;
    const current =
      index === 3 ? { code: 'B-HIENTAI', name: 'Khu B hiện tại' } : null;

    return {
      event: {
        id: `50000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
        occurredAtUtc:
          index === 6
            ? '2025-01-01T08:00:00Z'
            : `2026-10-${21 - index}T08:00:00Z`,
        action: unknown ? 'Historical.CustomAction' : 'property.update',
        outcome: index === 2 ? 'Denied' : 'Succeeded',
        reasonCode: index === 2 ? 'insufficient_capability' : null,
        workflowReference:
          index === 1 || index === 3 ? 'synthetic-workflow-1' : null,
        actor: {
          kind: system ? 'System' : 'User',
          id: system
            ? null
            : index === 2
              ? auditInactiveActorId
              : fixtureActors.Owner.id,
          currentDisplayName: system
            ? null
            : index === 2
              ? 'Nguyễn Minh An'
              : 'Chủ hệ thống',
        },
        resource: {
          type: unknown ? 'HistoricalResource' : 'Property',
          id: index === 3 ? fixtureIds.propertyB : fixtureIds.propertyA,
          reference: null,
          current,
        },
        property: propertyId === null ? null : { id: propertyId, current },
      },
      requiredCapability: 'property.manage',
      actorAccessSnapshot: {
        isRedacted: unknown,
        kind: system ? 'System' : 'User',
        id: system
          ? null
          : index === 2
            ? auditInactiveActorId
            : fixtureActors.Owner.id,
        roles: [
          {
            id: '20000000-0000-4000-8000-000000000001',
            name: unknown ? '' : 'Owner',
          },
        ],
        capabilities: unknown
          ? []
          : index === 1 || index === 3
            ? [...fixtureActors.Owner.globalCapabilities]
            : ['property.manage'],
      },
      changes: [
        {
          name: unknown ? 'HistoricalField' : 'Address',
          before: null,
          after: unknown ? null : 'set',
          isRedacted: unknown,
        },
      ],
      references: [],
      businessReason: unknown ? null : 'Dữ liệu kiểm tra tổng hợp',
      isBusinessReasonRedacted: unknown,
      traceId: `synthetic-audit-${index + 1}`,
    };
  },
);

export const auditFixtureOptions: AuditFilterOptions = {
  actions: [
    { code: 'property.update', label: 'Update property' },
    { code: 'Historical.CustomAction', label: 'Historical.CustomAction' },
  ],
  resourceTypes: [{ code: 'Property', label: 'Property' }],
  outcomes: [
    { code: 'Succeeded', label: 'Succeeded' },
    { code: 'Denied', label: 'Denied' },
  ],
  actorKinds: [
    { code: 'User', label: 'User' },
    { code: 'System', label: 'System' },
  ],
};
