import { canViewAppRoute, getAppRoute } from '@/app/route-catalog';
import {
  capabilityProblem,
  unknownCapabilities,
  localCapabilityMetadata,
  canAssignRole,
  membershipProblem,
  resultingPermissions,
  samePermissions,
} from '@/features/access/lib/access-policy';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { fixtureIds, mockRoles } from '@/testing/mocks/access-fixtures';

test('checks the entire resulting role plus grants against delegated authority', () => {
  const role = mockRoles.find((item) => item.id === fixtureIds.managerRole)!;
  expect(membershipProblem(role, [], ['property.read'], false)).toBe(
    'access:theResultingPermissionsExceedYourPermissionsAtThisProperty',
  );
  expect(
    membershipProblem(
      role,
      ['tenant.manage'],
      resultingPermissions(role, ['tenant.manage']),
      false,
    ),
  ).toBeNull();
  expect(
    samePermissions(['property.read', 'property.read'], ['property.read']),
  ).toBe(true);
});

test('rejects unreadable, protected and wrong-Property assignments', () => {
  const role = mockRoles[1];
  expect(membershipProblem({ ...role, capabilities: [] }, [], [], true)).toBe(
    'access:membersMustRetainPropertyRead',
  );
  expect(canAssignRole(mockRoles[0], fixtureIds.propertyA)).toBe(false);
  expect(canAssignRole(mockRoles[3], fixtureIds.propertyB)).toBe(false);
});

test('route authorization never unions global staff grants into Property capabilities', () => {
  const route = getAppRoute('access');
  const actor = {
    ...fixtureActors.Manager,
    globalCapabilities: ['access.users.manage'],
  };
  expect(canViewAppRoute(actor, route)).toBe(false);
  const context = { can: (key: string) => key === 'access.roles.manage' };
  expect(canViewAppRoute(actor, route, context)).toBe(true);
  expect(
    canViewAppRoute(fixtureActors.Owner, route, { can: () => false }),
  ).toBe(false);
});

test('replacement keys must be known, unique and eligible for operational roles and grants', () => {
  expect(
    unknownCapabilities(
      ['future.read', 'property.read', 'future.read'],
      localCapabilityMetadata,
    ),
  ).toEqual(['future.read']);
  expect(capabilityProblem(['future.read'], localCapabilityMetadata)).toBe(
    'access:someCapabilitiesAreUnrecognizedSynchronizeTheCapabilityCatalogBeforeSaving',
  );
  expect(
    capabilityProblem(
      ['property.read', 'property.read'],
      localCapabilityMetadata,
    ),
  ).toBe('access:eachCapabilityCanOnlyBeSelectedOnce');
  expect(capabilityProblem(['property.create'], localCapabilityMetadata)).toBe(
    'access:onlyValidPropertyLevelCapabilitiesMayBeSelected',
  );
  expect(capabilityProblem([], localCapabilityMetadata)).toBeNull();
});
