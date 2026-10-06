import { canViewAppRoute, getAppRoute } from '@/app/route-catalog';
import {
  canAssignRole,
  membershipProblem,
  resultingPermissions,
  samePermissions,
} from '@/features/access/lib/access-policy';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { fixtureIds, mockRoles } from '@/testing/mocks/access-fixtures';

test('checks the entire resulting role plus grants against delegated authority', () => {
  const role = mockRoles.find((item) => item.id === fixtureIds.managerRole)!;
  expect(membershipProblem(role, [], ['property.read'], false)).toMatch(
    /vượt quá/,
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
  expect(
    membershipProblem({ ...role, capabilities: [] }, [], [], true),
  ).toMatch(/property.read/);
  expect(canAssignRole(mockRoles[0], fixtureIds.propertyA)).toBe(false);
  expect(canAssignRole(mockRoles[3], fixtureIds.propertyB)).toBe(false);
});
test('route authorization never unions global staff grants into Property capabilities', () => {
  const route = getAppRoute('user-permission-audit');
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
