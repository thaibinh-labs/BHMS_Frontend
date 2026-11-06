import { messageText, type MessageMap } from '@/lib/i18n/controlled-errors';
import { translate } from '@/lib/i18n/instance';
import {
  fixtureIds,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';

import {
  accessErrors as accessErrorsDescriptors,
  accountErrors as accountErrorsDescriptors,
  assignmentField,
  createErrorFields,
  reasonErrors as reasonErrorsDescriptors,
  resolveAssignment,
  type DraftAssignment,
} from './user-create-model';

const renderErrors = (errors: MessageMap) =>
  Object.fromEntries(
    Object.entries(errors).map(([field, value]) => [
      field,
      messageText(value, translate),
    ]),
  );

const accountErrors = (...args: Parameters<typeof accountErrorsDescriptors>) =>
  renderErrors(accountErrorsDescriptors(...args));

const reasonErrors = (...args: Parameters<typeof reasonErrorsDescriptors>) =>
  renderErrors(reasonErrorsDescriptors(...args));

const accessErrors = (...args: Parameters<typeof accessErrorsDescriptors>) =>
  renderErrors(accessErrorsDescriptors(...args));

beforeEach(resetAccessFixtures);

const row = (): DraftAssignment => ({
  draftId: 'draft-a',
  propertyId: fixtureIds.propertyA,
  roleId: fixtureIds.localRole,
  role: structuredClone(
    mockRoles.find((item) => item.id === fixtureIds.localRole)!,
  ),
  extraCapabilities: [],
});

test('account validation distinguishes required, format, length, control characters, and matching without trimming secrets', () => {
  expect(
    accountErrors({ login: '', name: '', password: '', confirmation: '' }),
  ).toEqual({
    'profile.loginIdentifier': 'Nhập email đăng nhập.',
    'profile.displayName': 'Nhập tên hiển thị.',
    'credentials.initialPassword': 'Nhập mật khẩu ban đầu.',
    confirmation: 'Nhập lại mật khẩu để xác nhận.',
  });
  expect(
    accountErrors({
      login: 'invalid',
      name: 'a'.repeat(201),
      password: ' x ',
      confirmation: 'x',
    }),
  ).toMatchObject({
    'profile.loginIdentifier': expect.stringContaining('email hợp lệ'),
    'profile.displayName': 'Nhập tối đa 200 ký tự.',
    confirmation: 'Mật khẩu xác nhận không khớp.',
  });
  expect(
    accountErrors({
      login: 'staff@example.test',
      name: 'An\nBình',
      password: ' x ',
      confirmation: ' x ',
    }),
  ).toEqual({
    'profile.displayName': 'Không nhập ký tự điều khiển hoặc xuống dòng.',
  });
});

test('reason keeps the released single-line contract', () => {
  expect(reasonErrors('')).toEqual({ reason: 'Nhập lý do tạo tài khoản.' });
  expect(reasonErrors('a'.repeat(501))).toEqual({
    reason: 'Nhập tối đa 500 ký tự.',
  });
  expect(reasonErrors('one\ntwo').reason).toContain('một dòng');
  expect(reasonErrors('  Phân công vận hành  ')).toEqual({});
});

test('effective access deduplicates grants while retaining explicit overlap separately', () => {
  const draft = {
    ...row(),
    extraCapabilities: ['property.read', 'invoice.read'],
  };
  const state = resolveAssignment(draft, mockRoles, false, false);
  expect(messageText(state.problem, translate)).toBeUndefined();
  expect(state.additional).toEqual(['invoice.read', 'property.read']);
  expect(state.effective).toEqual([
    'invoice.read',
    'property.read',
    'tenant.read',
  ]);
  expect(draft.extraCapabilities).toEqual(['property.read', 'invoice.read']);
});

test('role drift and missing property-read prevent readiness before final submission', () => {
  const draft = row();
  const changed = mockRoles.map((role) =>
    role.id === draft.roleId
      ? {
          ...role,
          version: crypto.randomUUID(),
          capabilities: [...role.capabilities, 'invoice.read'],
        }
      : role,
  );
  expect(resolveAssignment(draft, changed, false, false)).toMatchObject({
    changed: true,
    problem: {
      key: 'users:theRoleHasChangedReviewAndConfirmTheNewPermissions',
    },
  });
  const noRead = { ...draft.role!, capabilities: ['invoice.read'] };
  expect(
    resolveAssignment({ ...draft, role: noRead }, [noRead], false, false)
      .problem?.key,
  ).toBe('users:propertyReadAccessIsRequiredChooseAnotherRoleOrAdd');
});

test('access validation rejects duplicates and pending/error reads, while Owner excludes inactive drafts', () => {
  const first = row();
  const duplicate = { ...first, draftId: 'draft-b' };
  const states = [first, duplicate].map((draft) =>
    resolveAssignment(draft, mockRoles, false, false),
  );
  expect(
    accessErrors(false, states)[assignmentField('draft-b', 'propertyId')],
  ).toContain('dòng khác');
  expect(
    accessErrors(false, [resolveAssignment(first, mockRoles, true, false)])[
      assignmentField('draft-a', 'availability')
    ],
  ).toContain('Đang kiểm tra');
  expect(
    accessErrors(false, [resolveAssignment(first, undefined, false, true)])[
      assignmentField('draft-a', 'availability')
    ],
  ).toContain('Không tải được');
  expect(accessErrors(true, states)).toEqual({});
});

test('create-specific error mapping supports server profile fields and stable assignment targets', () => {
  expect(
    createErrorFields({
      DisplayName: ['Name rejected'],
      'Credentials.InitialPassword': ['Policy rejected'],
      'assignments.draft-a.roleId': ['Role changed'],
    }),
  ).toEqual({
    'profile.displayName': 'Name rejected',
    'credentials.initialPassword': 'Policy rejected',
    'assignments.draft-a.roleId': 'Role changed',
  });
});

test('indexed API assignment errors target stable draft IDs and unknown paths target the group', () => {
  const assignments = [{ ...row(), draftId: 'draft-b' }, row()];
  expect(
    createErrorFields(
      {
        'Access.Assignments[1].RoleId': ['Role rejected'],
        'Assignments[0].PropertyId': ['Property rejected'],
        'Access.Assignments[5].RoleId': ['Assignment rejected'],
      },
      assignments,
    ),
  ).toEqual({
    'assignments.draft-a.roleId': 'Role rejected',
    'assignments.draft-b.propertyId': 'Property rejected',
    'access.assignments': 'Assignment rejected',
  });
});
