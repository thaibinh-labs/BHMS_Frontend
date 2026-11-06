import type { AccessRole, Capability } from '../api/access-contracts';

export const moduleLabels: Record<string, string> = {
  property: 'Khu trọ',
  tenant: 'Người thuê',
  contract: 'Hợp đồng',
  deposit: 'Tiền cọc',
  billing: 'Điện nước và dịch vụ',
  invoice: 'Hóa đơn',
  payment: 'Thanh toán',
  access: 'Quản trị quyền',
  audit: 'Nhật ký',
  report: 'Báo cáo',
};
export const permissionGroupLabels: Record<string, string> = {
  operations: 'Khu trọ và cư dân',
  finance: 'Tài chính vận hành',
  administration: 'Quyền và theo dõi',
};
export const permissionGroupModules: Record<string, readonly string[]> = {
  operations: ['property', 'tenant', 'contract', 'deposit'],
  finance: ['billing', 'invoice', 'payment'],
  administration: ['access', 'audit', 'report'],
};
const actionLabels: Record<string, string> = {
  create: 'Tạo',
  read: 'Xem',
  manage: 'Quản lý',
  record: 'Ghi nhận',
  correct: 'Điều chỉnh',
  'sensitive.read': 'Xem thông tin nhạy cảm',
  'users.manage': 'Quản lý người dùng',
  'roles.manage': 'Quản lý vai trò',
  'operational.read': 'Xem vận hành',
  'financial.read': 'Xem tài chính',
};
export const capabilityLabel = (capability: Capability) =>
  actionLabels[capability.action] ?? capability.action;
export const capabilityGroup = (module: string) =>
  Object.entries(permissionGroupModules).find(([, modules]) =>
    modules.includes(module),
  )?.[0] ?? module;
const keys = [
  'property.create',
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
  'invoice.correct',
  'payment.record',
  'payment.correct',
  'access.users.manage',
  'access.roles.manage',
  'audit.read',
  'report.operational.read',
  'report.financial.read',
];
const ownerOnly = new Set([
  'property.create',
  'invoice.correct',
  'payment.correct',
]);
export const localCapabilityMetadata: Capability[] = keys.map((key) => ({
  key,
  module: key.split('.')[0],
  action: key.slice(key.indexOf('.') + 1),
  propertyEligible: !ownerOnly.has(key),
}));
export const protectedCapabilities = [
  'access.users.manage',
  'access.roles.manage',
];
export const resultingPermissions = (
  role: AccessRole | undefined,
  grants: readonly string[],
) => [...new Set([...(role?.capabilities ?? []), ...grants])].sort();
export const fitsCeiling = (
  keys: readonly string[],
  ceiling: readonly string[],
) => keys.every((key) => ceiling.includes(key));
export const samePermissions = (a: readonly string[], b: readonly string[]) =>
  new Set(a).size === new Set(b).size && a.every((key) => b.includes(key));
export const canAssignRole = (role: AccessRole, propertyId: string) =>
  role.isActive &&
  !role.isProtected &&
  (role.propertyId === null || role.propertyId === propertyId);

export const membershipProblem = (
  role: AccessRole | undefined,
  grants: readonly string[],
  ceiling: readonly string[],
  isGlobal: boolean,
) => {
  if (!role?.isActive || role.isProtected)
    return 'Chọn vai trò đang hoạt động trong khu trọ.';
  const next = resultingPermissions(role, grants);
  if (!next.includes('property.read'))
    return 'Thành viên phải giữ quyền property.read.';
  if (!isGlobal && !fitsCeiling(next, ceiling))
    return 'Quyền sau khi lưu vượt quá quyền của bạn tại khu trọ này.';

  return null;
};

/** Retain returned identifiers; incomplete metadata must never drive replacement. */
export const unknownCapabilities = (
  keys: readonly string[],
  metadata: readonly Capability[],
) =>
  [...new Set(keys)].filter(
    (key) => !metadata.some((item) => item.key === key),
  );

export const capabilityProblem = (
  keys: readonly string[],
  metadata: readonly Capability[],
  propertyEligible = true,
) => {
  if (new Set(keys).size !== keys.length)
    return 'Mỗi quyền chỉ được chọn một lần.';
  if (unknownCapabilities(keys, metadata).length)
    return 'Có quyền chưa được nhận diện. Cần đồng bộ danh mục quyền trước khi lưu.';
  if (
    propertyEligible &&
    keys.some(
      (key) => !metadata.find((item) => item.key === key)?.propertyEligible,
    )
  )
    return 'Chỉ được chọn quyền vận hành hợp lệ trong khu trọ.';

  return null;
};
