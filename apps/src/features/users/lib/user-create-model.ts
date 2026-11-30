import { normalizeFieldPath } from '@/lib/form-feedback';
import {
  message,
  type MessageMap,
  type MessageDescriptor,
} from '@/lib/i18n/controlled-errors';

import { createUserAccountSchema } from '../api/users';
import type { AssignmentDraft } from '../components/assignment-fields';

export type AccountDraft = {
  login: string;
  name: string;
  password: string;
  confirmation: string;
};
export type DraftAssignment = AssignmentDraft & { draftId: string };
export type FormErrors = MessageMap;

export const assignmentField = (id: string, field: string) =>
  `assignments.${id}.${field}`;

export const accountErrors = (account: AccountDraft): FormErrors => {
  const errors: FormErrors = {};
  const result = createUserAccountSchema.shape.profile.safeParse({
    loginIdentifier: account.login,
    displayName: account.name,
  });

  if (!result.success)
    for (const issue of result.error.issues) {
      const key = `profile.${String(issue.path[0])}`;
      if (errors[key]) continue;
      const email = issue.path[0] === 'loginIdentifier';
      errors[key] =
        issue.code === 'custom'
          ? message('users:doNotEnterControlCharactersOrLineBreaks')
          : issue.code === 'too_big'
            ? message('users:enterAtMostValueCharacters', {
                v0: email ? 256 : 200,
              })
            : issue.code === 'invalid_format'
              ? message('users:enterAValidEmailAddressForExampleNameCompanyCom')
              : email
                ? message('users:enterALoginEmail')
                : message('users:enterADisplayName');
    }

  if (!account.password)
    errors['credentials.initialPassword'] = message(
      'users:enterAnInitialPassword',
    );
  if (!account.confirmation)
    errors.confirmation = message('users:reEnterThePasswordToConfirm');
  else if (account.password !== account.confirmation)
    errors.confirmation = message('users:passwordConfirmationDoesNotMatch');

  return errors;
};

export const reasonErrors = (reason: string): FormErrors => {
  const result = createUserAccountSchema.shape.reason.safeParse(reason);
  if (result.success) return {};
  const issue = result.error.issues[0];

  return {
    reason:
      issue.code === 'too_big'
        ? message('users:enterAtMost500Characters')
        : issue.code === 'custom'
          ? message('users:enterASingleLineReasonWithoutControlCharacters')
          : message('users:enterAReasonForAccountCreation'),
  };
};

export const accessErrors = (
  owner: boolean,
  assignments: readonly DraftAssignment[],
): FormErrors => {
  if (owner) return {};
  if (!assignments.length)
    return {
      'access.assignments': message(
        'users:addAtLeastOnePropertyAndSelectARole',
      ),
    };
  const errors: FormErrors = {};
  const seen = new Set<string>();

  for (const row of assignments) {
    const problem: [string, MessageDescriptor] | undefined = !row.propertyId
      ? ['propertyId', message('users:selectAPropertyToAssignAccess')]
      : seen.has(row.propertyId)
        ? [
            'propertyId',
            message('users:thisPropertyIsAlreadyAssignedInAnotherRow'),
          ]
        : !row.role
          ? ['role', message('users:selectARoleAtThisProperty')]
          : undefined;
    if (problem) errors[assignmentField(row.draftId, problem[0])] = problem[1];
    seen.add(row.propertyId);
  }

  return errors;
};

export const createErrorFields = (
  fields: Record<string, string[]>,
  assignments: readonly DraftAssignment[] = [],
): FormErrors =>
  Object.fromEntries(
    Object.entries(fields).map(([path, messages]) => {
      const key = normalizeFieldPath(path);
      const indexed = /^(?:access\.)?assignments\.(\d+)\.(.+)$/.exec(key);

      if (indexed) {
        const row = assignments[Number(indexed[1])];
        const field = indexed[2];

        return [
          row && (field === 'propertyId' || field === 'role')
            ? assignmentField(row.draftId, field)
            : 'access.assignments',
          messages.join(' '),
        ];
      }

      const mapped = key.startsWith('assignments.')
        ? key
        : key === 'displayName'
          ? 'profile.displayName'
          : key === 'loginIdentifier'
            ? 'profile.loginIdentifier'
            : /password|credentials/i.test(key)
              ? 'credentials.initialPassword'
              : /access|role|property/i.test(key)
                ? 'access.assignments'
                : key;

      return [mapped, messages.join(' ')];
    }),
  );
