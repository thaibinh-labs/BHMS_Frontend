import { localCapabilityMetadata } from '@/features/access/onboarding';
import type {
  AccessRole,
  Assignment,
} from '@/features/access/onboarding-contracts';
import { normalizeFieldPath } from '@/lib/form-feedback';
import {
  message,
  type MessageMap,
  type MessageDescriptor,
} from '@/lib/i18n/controlled-errors';

import { createUserAccountSchema } from '../api/users';

export type AccountDraft = {
  login: string;
  name: string;
  password: string;
  confirmation: string;
};
export type DraftAssignment = Assignment & {
  draftId: string;
  propertyLabel?: string;
  role?: AccessRole;
};
export type FormErrors = MessageMap;
export type AssignmentState = {
  row: DraftAssignment;
  currentRole?: AccessRole;
  options: AccessRole[];
  inherited: string[];
  additional: string[];
  effective: string[];
  problem?: MessageDescriptor;
  field: string;
  loading: boolean;
  failed: boolean;
  changed: boolean;
};

export const assignmentField = (id: string, field: string) =>
  `assignments.${id}.${field}`;

export const eligible = (role: AccessRole, propertyId: string) =>
  role.isActive &&
  !role.isProtected &&
  (role.propertyId === null || role.propertyId === propertyId);

export const roleSignature = (role: AccessRole) =>
  JSON.stringify([
    role.id,
    role.version,
    role.name,
    [...role.capabilities].sort(),
    role.isActive,
    role.isProtected,
    role.propertyId,
  ]);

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

export const resolveAssignment = (
  row: DraftAssignment,
  roles: AccessRole[] | undefined,
  loading: boolean,
  failed: boolean,
): AssignmentState => {
  const options = roles?.filter((role) => eligible(role, row.propertyId)) ?? [];
  const currentRole = options.find((role) => role.id === row.roleId);
  const inherited = [...new Set(row.role?.capabilities ?? [])].sort();
  const additional = [...new Set(row.extraCapabilities)].sort();
  const effective = [...new Set([...inherited, ...additional])].sort();
  const changed = Boolean(
    row.role &&
      currentRole &&
      roleSignature(row.role) !== roleSignature(currentRole),
  );
  let problem: MessageDescriptor | undefined;
  let field = assignmentField(row.draftId, 'roleId');
  if (!row.propertyId) {
    problem = message('users:selectAPropertyToAssignAccess');
    field = assignmentField(row.draftId, 'propertyId');
  } else if (loading) {
    problem = message('users:checkingRolesAtThisProperty');
    field = assignmentField(row.draftId, 'availability');
  } else if (failed) {
    problem = message('users:couldNotLoadRolesReloadBeforeContinuing');
    field = assignmentField(row.draftId, 'availability');
  } else if (!row.roleId || !row.role || !currentRole)
    problem = message('users:selectAnActiveRoleSuitableForThisProperty');
  else if (changed)
    problem = message(
      'users:theRoleHasChangedReviewAndConfirmTheNewPermissions',
    );
  else if (!effective.includes('property.read'))
    problem = message(
      'users:propertyReadAccessIsRequiredChooseAnotherRoleOrAdd',
    );
  else if (
    additional.some(
      (key) =>
        !localCapabilityMetadata.some(
          (item) => item.key === key && item.propertyEligible,
        ),
    ) ||
    inherited.some((key) =>
      localCapabilityMetadata.some(
        (item) => item.key === key && !item.propertyEligible,
      ),
    )
  )
    problem = message(
      'users:someCapabilitiesDoNotFitThePropertyScopeReviewThe',
    );

  return {
    row,
    currentRole,
    options,
    inherited,
    additional,
    effective,
    problem,
    field,
    loading,
    failed,
    changed,
  };
};

export const accessErrors = (
  owner: boolean,
  assignments: AssignmentState[],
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

  for (const state of assignments) {
    if (state.problem) errors[state.field] = state.problem;
    if (state.row.propertyId && seen.has(state.row.propertyId))
      errors[assignmentField(state.row.draftId, 'propertyId')] = message(
        'users:thisPropertyIsAlreadyAssignedInAnotherRow',
      );
    seen.add(state.row.propertyId);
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
          row && (field === 'propertyId' || field === 'roleId')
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
              : /access|role|property|capabilit/i.test(key)
                ? 'access.assignments'
                : key;

      return [mapped, messages.join(' ')];
    }),
  );
