import type { PropertyAccess } from '@/features/access/api/access-contracts';
import type {
  Building,
  Floor,
} from '@/features/properties/api/hierarchy-contracts';
import type { Property } from '@/features/properties/api/property-contracts';
import type { RoomMutationResult } from '@/features/properties/api/room-contracts';
import type { Assignment, Role, UserAccount } from '@/features/users/api/users';
import { capabilityKeys } from '@/lib/capabilities';
import { fixtureActors, type FixtureRole } from '@/lib/session/fixture-actors';

export const fixtureIds = {
  propertyA: '10000000-0000-4000-8000-000000000001',
  propertyB: '10000000-0000-4000-8000-000000000002',
};

type MockAccess = {
  userId: string;
  accessVersion: string;
  isGlobalOwner: boolean;
  assignments: Assignment[];
};

export let mockProperties: Property[] = [];
export let mockBuildings: Building[] = [];
export let mockFloors: Floor[] = [];
export let mockRooms: RoomMutationResult[] = [];
/** The fixed roles, mirroring the backend catalogue; tests may narrow or widen them. */
export let mockRoles: Role[] = [];
export let mockAccess: Record<string, MockAccess> = {};

type AccountProfile = Omit<
  UserAccount,
  'accessVersion' | 'assignments' | 'isGlobalOwner'
>;

/** Profiles contain no password or credential state. Access documents remain authoritative. */
export let mockAccounts: Record<string, AccountProfile> = {};

export const resetAccessFixtures = () => {
  mockRooms = [];
  mockBuildings = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      propertyId: fixtureIds.propertyA,
      code: 'B1',
      name: 'Tòa nhà A',
      status: 'active',
      version: 1,
    },
  ];
  mockFloors = [];
  mockAccounts = Object.fromEntries(
    Object.entries(fixtureActors).map(([name, actor]) => [
      actor.id,
      {
        id: actor.id,
        loginIdentifier: `${name === 'CashierAccountant' ? 'cashier' : name.toLowerCase()}@local`,
        displayName: actor.displayName,
        isActive: actor.isActive,
        createdAtUtc: null,
        createdByUserId: null,
        lastModifiedAtUtc: null,
        lastModifiedByUserId: null,
      },
    ]),
  );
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
      name: 'Manager',
      capabilities: [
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
        'payment.record',
        'audit.read',
        'report.operational.read',
        'report.financial.read',
      ],
    },
    {
      name: 'CashierAccountant',
      capabilities: [
        'property.read',
        'tenant.read',
        'contract.read',
        'deposit.record',
        'billing.read',
        'invoice.read',
        'payment.record',
        'report.financial.read',
      ],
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
                  role:
                    name === 'CashierAccountant'
                      ? ('CashierAccountant' as const)
                      : ('Manager' as const),
                },
                ...(name === 'Manager'
                  ? [
                      {
                        propertyId: fixtureIds.propertyB,
                        role: 'Manager' as const,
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
    ...mockAccounts[actor.id],
    accessVersion: access.accessVersion,
    hasGlobalPropertyAccess: access.isGlobalOwner,
    globalCapabilities: access.isGlobalOwner
      ? fixtureActors.Owner.globalCapabilities
      : [],
  };
};

export const readMockAccount = (id: string): UserAccount | null => {
  const profile = mockAccounts[id];
  const access = mockAccess[id];

  return profile && access
    ? {
        ...profile,
        accessVersion: access.accessVersion,
        isGlobalOwner: access.isGlobalOwner,
        assignments: access.assignments,
      }
    : null;
};

export const hasReadableMockAccess = (id: string) =>
  mockAccess[id]?.isGlobalOwner ||
  Boolean(
    mockAccess[id]?.assignments.some((assignment) =>
      mockPropertyAccess(
        id,
        assignment.propertyId,
      )?.effectiveCapabilities.includes('property.read'),
    ),
  );

export const mockPropertyAccess = (
  userId: string,
  propertyId: string,
): PropertyAccess | null => {
  if (!mockProperties.some((property) => property.id === propertyId))
    return null;
  const access = mockAccess[userId];
  if (!access) return null;

  if (access.isGlobalOwner)
    return {
      propertyId,
      role: 'Owner',
      effectiveCapabilities: [...capabilityKeys],
      accessVersion: access.accessVersion,
      hasGlobalAccess: true,
    };

  const assignment = access.assignments.find(
    (item) => item.propertyId === propertyId,
  );
  const role = mockRoles.find((item) => item.name === assignment?.role);
  if (!assignment || !role) return null;

  return {
    propertyId,
    role: role.name,
    effectiveCapabilities: [...new Set(role.capabilities)],
    accessVersion: access.accessVersion,
    hasGlobalAccess: false,
  };
};
