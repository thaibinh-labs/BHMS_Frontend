import type { BhmsRole, CurrentActor } from './session-contract';

const allCapabilities = [
  'dashboard.view',
  'property.view',
  'tenant.view',
  'contract.view',
  'meter.view',
  'invoice.view',
  'user.view',
] as const;

export const fixtureActors: Record<BhmsRole, CurrentActor> = {
  Owner: {
    id: 'actor-owner',
    displayName: 'Chủ hệ thống',
    role: 'Owner',
    capabilities: allCapabilities,
    assignedPropertyIds: ['property-a', 'property-b'],
    isActive: true,
    fieldVisibilityPermissions: ['financial.read', 'audit.read'],
  },
  Manager: {
    id: 'actor-manager',
    displayName: 'Quản lý khu trọ',
    role: 'Manager',
    capabilities: [
      'dashboard.view',
      'property.view',
      'tenant.view',
      'contract.view',
      'meter.view',
      'invoice.view',
    ],
    assignedPropertyIds: ['property-a'],
    isActive: true,
    fieldVisibilityPermissions: ['financial.read'],
  },
  Cashier: {
    id: 'actor-cashier',
    displayName: 'Thu ngân',
    role: 'Cashier',
    capabilities: ['dashboard.view', 'invoice.view'],
    assignedPropertyIds: ['property-a'],
    isActive: true,
    fieldVisibilityPermissions: ['payment.read'],
  },
};
