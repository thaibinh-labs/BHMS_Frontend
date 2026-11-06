import { localCapabilityMetadata } from '@/features/access/onboarding';
import type {
  AccessRole,
  Assignment,
} from '@/features/access/onboarding-contracts';
import { normalizeFieldPath } from '@/lib/form-feedback';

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
export type FormErrors = Record<string, string>;
export type AssignmentState = {
  row: DraftAssignment;
  currentRole?: AccessRole;
  options: AccessRole[];
  inherited: string[];
  additional: string[];
  effective: string[];
  problem?: string;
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
      const key = `profile.${issue.path[0]}`;
      if (errors[key]) continue;
      const email = issue.path[0] === 'loginIdentifier';
      errors[key] =
        issue.code === 'custom'
          ? 'Không nhập ký tự điều khiển hoặc xuống dòng.'
          : issue.code === 'too_big'
            ? `Nhập tối đa ${email ? 256 : 200} ký tự.`
            : issue.code === 'invalid_string'
              ? 'Nhập địa chỉ email hợp lệ, ví dụ ten@congty.vn.'
              : email
                ? 'Nhập email đăng nhập.'
                : 'Nhập tên hiển thị.';
    }

  if (!account.password)
    errors['credentials.initialPassword'] = 'Nhập mật khẩu ban đầu.';
  if (!account.confirmation)
    errors.confirmation = 'Nhập lại mật khẩu để xác nhận.';
  else if (account.password !== account.confirmation)
    errors.confirmation = 'Mật khẩu xác nhận không khớp.';

  return errors;
};

export const reasonErrors = (reason: string): FormErrors => {
  const result = createUserAccountSchema.shape.reason.safeParse(reason);
  if (result.success) return {};
  const issue = result.error.issues[0];

  return {
    reason:
      issue.code === 'too_big'
        ? 'Nhập tối đa 500 ký tự.'
        : issue.code === 'custom'
          ? 'Nhập lý do trên một dòng, không có ký tự điều khiển.'
          : 'Nhập lý do tạo tài khoản.',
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
  let problem: string | undefined;
  let field = assignmentField(row.draftId, 'roleId');
  if (!row.propertyId) {
    problem = 'Chọn khu trọ để phân quyền.';
    field = assignmentField(row.draftId, 'propertyId');
  } else if (loading) {
    problem = 'Đang kiểm tra vai trò tại khu trọ này.';
    field = assignmentField(row.draftId, 'availability');
  } else if (failed) {
    problem = 'Không tải được vai trò. Thử tải lại trước khi tiếp tục.';
    field = assignmentField(row.draftId, 'availability');
  } else if (!row.roleId || !row.role || !currentRole)
    problem = 'Chọn một vai trò đang hoạt động và phù hợp với khu trọ.';
  else if (changed)
    problem = 'Vai trò đã thay đổi. Xem quyền mới và xác nhận cập nhật.';
  else if (!effective.includes('property.read'))
    problem =
      'Cần quyền xem khu trọ. Chọn vai trò khác hoặc bổ sung quyền Xem khu trọ.';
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
    problem =
      'Có quyền không phù hợp với phạm vi khu trọ. Kiểm tra lại vai trò và quyền bổ sung.';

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
      'access.assignments': 'Thêm ít nhất một khu trọ và chọn vai trò.',
    };
  const errors: FormErrors = {};
  const seen = new Set<string>();

  for (const state of assignments) {
    if (state.problem) errors[state.field] = state.problem;
    if (state.row.propertyId && seen.has(state.row.propertyId))
      errors[assignmentField(state.row.draftId, 'propertyId')] =
        'Khu trọ này đã được phân quyền ở dòng khác.';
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
