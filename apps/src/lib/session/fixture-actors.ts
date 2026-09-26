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
    id: 'actor-owner',
    displayName: 'Chủ hệ thống',
    roles: ['Owner'],
    capabilities: ownerCapabilities,
    isActive: true,
  },
  Manager: {
    id: 'actor-manager',
    displayName: 'Quản lý khu trọ',
    roles: ['Manager'],
    capabilities: [
      'report.operational.read',
      'property.read',
      'tenant.read',
      'contract.read',
      'invoice.read',
    ],
    isActive: true,
  },
  CashierAccountant: {
    id: 'actor-cashier',
    displayName: 'Thu ngân',
    roles: ['CashierAccountant'],
    capabilities: ['property.read', 'invoice.read'],
    isActive: true,
  },
};
