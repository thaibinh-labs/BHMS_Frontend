import { accessKeys, accessMemberQuery } from './access-keys';

const actor = { id: 'a', accessVersion: 'v1' };

test('member-removal skip matches only that member document', () => {
  expect(accessMemberQuery(accessKeys.member(actor, 'p', 'u'), 'u')).toBe(true);
  expect(accessMemberQuery(accessKeys.member(actor, null, 'u'), 'u')).toBe(
    true,
  );
  expect(accessMemberQuery(accessKeys.member(actor, 'p', 'x'), 'u')).toBe(
    false,
  );
  expect(accessMemberQuery(accessKeys.user(actor, 'p', 'u'), 'u')).toBe(false);
  expect(accessMemberQuery(['member', 'u'], 'u')).toBe(false);
});
