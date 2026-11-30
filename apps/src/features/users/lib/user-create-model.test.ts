import { messageText, type MessageMap } from '@/lib/i18n/controlled-errors';
import { translate } from '@/lib/i18n/instance';
import { fixtureIds } from '@/testing/mocks/access-fixtures';

import {
  accessErrors as accessErrorsDescriptors,
  accountErrors as accountErrorsDescriptors,
  assignmentField,
  createErrorFields,
  reasonErrors as reasonErrorsDescriptors,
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

const row = (): DraftAssignment => ({
  draftId: 'draft-a',
  propertyId: fixtureIds.propertyA,
  role: 'Manager',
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

test('access validation requires a Property and a role once per row, while Owner needs none', () => {
  const first = row();
  const duplicate = { ...first, draftId: 'draft-b' };
  expect(
    accessErrors(false, [first, duplicate])[
      assignmentField('draft-b', 'propertyId')
    ],
  ).toContain('dòng khác');
  expect(
    Object.keys(
      accessErrors(false, [
        { ...first, propertyId: '' },
        { ...duplicate, propertyId: fixtureIds.propertyB, role: '' },
      ]),
    ),
  ).toEqual([
    assignmentField('draft-a', 'propertyId'),
    assignmentField('draft-b', 'role'),
  ]);
  expect(accessErrors(false, [])).toHaveProperty(['access.assignments']);
  expect(accessErrors(true, [first, duplicate])).toEqual({});
});

test('create-specific error mapping supports server profile fields and stable assignment targets', () => {
  expect(
    createErrorFields({
      DisplayName: ['Name rejected'],
      'Credentials.InitialPassword': ['Policy rejected'],
      'assignments.draft-a.role': ['Role changed'],
    }),
  ).toEqual({
    'profile.displayName': 'Name rejected',
    'credentials.initialPassword': 'Policy rejected',
    'assignments.draft-a.role': 'Role changed',
  });
});

test('indexed API assignment errors target stable draft IDs and unknown paths target the group', () => {
  const assignments = [{ ...row(), draftId: 'draft-b' }, row()];
  expect(
    createErrorFields(
      {
        'Access.Assignments[1].Role': ['Role rejected'],
        'Assignments[0].PropertyId': ['Property rejected'],
        'Access.Assignments[5].Role': ['Assignment rejected'],
      },
      assignments,
    ),
  ).toEqual({
    'assignments.draft-a.role': 'Role rejected',
    'assignments.draft-b.propertyId': 'Property rejected',
    'access.assignments': 'Assignment rejected',
  });
});
