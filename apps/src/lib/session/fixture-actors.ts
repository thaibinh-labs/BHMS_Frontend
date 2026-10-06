import type { CurrentActor } from './session-contract';

export type FixtureRole =
  | 'Owner'
  | 'Manager'
  | 'CashierAccountant'
  | 'Delegate';

const ownerCapabilities = [
  'property.create',
  'property.read',
  'property.manage',
  'tenant.read',
  'tenant.manage',
  'tenant.sensitive.read',
  'contract.read',
  'contract.manage',
  'deposit.record',
  'billing.read',
  'billing.manage',
  'invoice.read',
  'invoice.manage',
  'invoice.correct',
  'payment.record',
  'payment.correct',
  'access.users.manage',
  'access.roles.manage',
  'audit.read',
  'report.operational.read',
  'report.financial.read',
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
  Delegate: {
    id: '00000000-0000-4000-8000-000000000004',
    displayName: 'Quản trị khu trọ',
    hasGlobalPropertyAccess: false,
    globalCapabilities: [],
    accessVersion: '00000000-0000-4000-8000-000000000104',
    isActive: true,
  },
};
