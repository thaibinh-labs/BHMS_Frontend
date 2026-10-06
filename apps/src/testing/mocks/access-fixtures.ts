import { localCapabilityMetadata } from '@/features/access/lib/access-policy';
import type {
  AccessRole,
  Property,
  UserAccess,
  PropertyAccess,
} from '@/lib/api-contracts';
import { fixtureActors, type FixtureRole } from '@/lib/session/fixture-actors';

export const fixtureIds = {
  propertyA: '10000000-0000-4000-8000-000000000001',
  propertyB: '10000000-0000-4000-8000-000000000002',
  ownerRole: '20000000-0000-4000-8000-000000000001',
  managerRole: '20000000-0000-4000-8000-000000000002',
  cashierRole: '20000000-0000-4000-8000-000000000003',
  localRole: '20000000-0000-4000-8000-000000000004',
};
const allKeys = localCapabilityMetadata.map((item) => item.key);
export const operationalKeys = localCapabilityMetadata
  .filter((item) => item.propertyEligible)
  .map((item) => item.key);
export let mockProperties: Property[] = [];
export let mockRoles: AccessRole[] = [];
export let mockAccess: Record<string, UserAccess> = {};
export const resetAccessFixtures = () => {
  mockProperties = [
    {
      id: fixtureIds.propertyA,
      code: 'A',
      name: 'Khu trọ An Bình',
      status: 'active',
      version: 1,
      address: 'Quận 1',
      description: null,
    },
    {
      id: fixtureIds.propertyB,
      code: 'B',
      name: 'Khu trọ với tên dài để kiểm tra giao diện và lựa chọn phạm vi hoạt động',
      status: 'active',
      version: 1,
      address: null,
      description: null,
    },
  ];
  mockRoles = [
    {
      id: fixtureIds.ownerRole,
      name: 'Owner',
      propertyId: null,
      isActive: true,
      isProtected: true,
      version: '30000000-0000-4000-8000-000000000001',
      capabilities: allKeys,
    },
    {
      id: fixtureIds.managerRole,
      name: 'Manager',
      propertyId: null,
      isActive: true,
      isProtected: false,
      version: '30000000-0000-4000-8000-000000000002',
      capabilities: [
        'property.read',
        'property.manage',
        'tenant.read',
        'contract.read',
        'invoice.read',
        'report.operational.read',
      ],
    },
    {
      id: fixtureIds.cashierRole,
      name: 'Cashier/Accountant',
      propertyId: null,
      isActive: true,
      isProtected: false,
      version: '30000000-0000-4000-8000-000000000003',
      capabilities: ['property.read', 'invoice.read', 'payment.record'],
    },
    {
      id: fixtureIds.localRole,
      name: 'Tra cứu khu trọ',
      propertyId: fixtureIds.propertyA,
      isActive: true,
      isProtected: false,
      version: '30000000-0000-4000-8000-000000000004',
      capabilities: ['property.read', 'tenant.read'],
    },
  ];
  mockAccess = Object.fromEntries(
    Object.entries(fixtureActors).map(([name, actor]) => [
      actor.id,
      {
        userId: actor.id,
        accessVersion: actor.accessVersion,
        isGlobalOwner: name === 'Owner',
        assignments:
          name === 'Owner'
            ? []
            : [
                {
                  propertyId: fixtureIds.propertyA,
                  roleId:
                    name === 'CashierAccountant'
                      ? fixtureIds.cashierRole
                      : fixtureIds.managerRole,
                  extraCapabilities: name === 'Delegate' ? operationalKeys : [],
                },
                ...(name === 'Manager'
                  ? [
                      {
                        propertyId: fixtureIds.propertyB,
                        roleId: fixtureIds.managerRole,
                        extraCapabilities: [],
                      },
                    ]
                  : []),
              ],
      },
    ]),
  );
};
resetAccessFixtures();
export const fixtureActor = (name: FixtureRole) => {
  const actor = fixtureActors[name];
  const access = mockAccess[actor.id];
  return {
    ...actor,
    accessVersion: access.accessVersion,
    hasGlobalPropertyAccess: access.isGlobalOwner,
    globalCapabilities: access.isGlobalOwner
      ? mockRoles.find((role) => role.isProtected)!.capabilities
      : [],
  };
};
export const mockPropertyAccess = (
  userId: string,
  propertyId: string,
): PropertyAccess | null => {
  if (!mockProperties.some((property) => property.id === propertyId))
    return null;
  const access = mockAccess[userId];
  if (!access) return null;
  if (access.isGlobalOwner) {
    const role = mockRoles.find((item) => item.isProtected)!;
    return {
      propertyId,
      roleId: role.id,
      roleName: role.name,
      roleCapabilities: role.capabilities,
      extraCapabilities: [],
      effectiveCapabilities: role.capabilities,
      accessVersion: access.accessVersion,
      hasGlobalAccess: true,
    };
  }
  const assignment = access.assignments.find(
    (item) => item.propertyId === propertyId,
  );
  const role = mockRoles.find(
    (item) =>
      item.id === assignment?.roleId &&
      item.isActive &&
      !item.isProtected &&
      (item.propertyId === null || item.propertyId === propertyId),
  );
  if (!assignment || !role) return null;
  return {
    propertyId,
    roleId: role.id,
    roleName: role.name,
    roleCapabilities: role.capabilities,
    extraCapabilities: assignment.extraCapabilities,
    effectiveCapabilities: [
      ...new Set([...role.capabilities, ...assignment.extraCapabilities]),
    ],
    accessVersion: access.accessVersion,
    hasGlobalAccess: false,
  };
};
