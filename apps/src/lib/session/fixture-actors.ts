import type { CurrentActor } from './session-contract';

export type FixtureRole = 'Owner' | 'Manager' | 'CashierAccountant';

const ownerCapabilities = [
  'report.operational.read',
  'property.read',
  'tenant.read',
  'contract.read',
  'invoice.read',
  'access.users.manage',
  'access.roles.manage',
  'audit.read',
] as const;

export const fixtureActors: Record<FixtureRole, CurrentActor> = {
  Owner: {
    id: '00000000-0000-4000-8000-000000000001',
    displayName: 'Chủ hệ thống',
    hasGlobalPropertyAccess: true,
    globalCapabilities: ownerCapabilities,
    accessVersion: '00000000-0000-4000-8000-000000000101',
    isActive: true,
  },
  Manager: {
    id: '00000000-0000-4000-8000-000000000002',
    displayName: 'Quản lý khu trọ',
    hasGlobalPropertyAccess: false,
    globalCapabilities: [],
    accessVersion: '00000000-0000-4000-8000-000000000102',
    isActive: true,
  },
  CashierAccountant: {
    id: '00000000-0000-4000-8000-000000000003',
    displayName: 'Thu ngân',
    hasGlobalPropertyAccess: false,
    globalCapabilities: [],
    accessVersion: '00000000-0000-4000-8000-000000000103',
    isActive: true,
  },
};
