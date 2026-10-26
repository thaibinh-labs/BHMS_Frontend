/** Presentation only. Exact wire codes and recorded evidence remain unchanged. */
export const auditMessages: Record<string, Readonly<Record<string, string>>> = {
  actions: {
    'room.create': 'Tạo phòng',
    'room.update': 'Cập nhật phòng',
    'room.deactivate': 'Ngưng hoạt động phòng',
    'room.reactivate': 'Kích hoạt lại phòng',
    'access.user.replace': 'Thay thế quyền truy cập người dùng',
    'access.property.replace': 'Thay thế quyền truy cập khu trọ',
    'access.development.reset': 'Đặt lại quyền truy cập phát triển',
    'identity.user.create': 'Tạo người dùng',
    'identity.user.profile.update': 'Cập nhật hồ sơ người dùng',
    'identity.user.password.reset': 'Đặt lại mật khẩu người dùng',
    'identity.user.password.change': 'Đổi mật khẩu',
    'identity.bootstrap_owner': 'Khởi tạo chủ hệ thống',
    'identity.user.status.set': 'Thay đổi trạng thái người dùng',
    'access.role.create': 'Tạo vai trò',
    'access.role.capabilities.set': 'Cập nhật quyền của vai trò',
    'property.create': 'Tạo khu trọ',
    'property.update': 'Cập nhật khu trọ',
    'property.deactivate': 'Ngưng hoạt động khu trọ',
    'property.reactivate': 'Kích hoạt lại khu trọ',
    'building.create': 'Tạo tòa nhà',
    'building.update': 'Cập nhật tòa nhà',
    'building.deactivate': 'Ngưng hoạt động tòa nhà',
    'building.reactivate': 'Kích hoạt lại tòa nhà',
    'floor.create': 'Tạo tầng',
    'floor.update': 'Cập nhật tầng',
    'floor.deactivate': 'Ngưng hoạt động tầng',
    'floor.reactivate': 'Kích hoạt lại tầng',
  },
  resourceTypes: {
    Role: 'Vai trò',
    User: 'Người dùng',
    Property: 'Khu trọ',
    Building: 'Tòa nhà',
    Floor: 'Tầng',
    Room: 'Phòng',
  },
  outcomes: { Succeeded: 'Thành công', Denied: 'Bị từ chối' },
  actorKinds: { User: 'Người dùng', System: 'Hệ thống' },
};

type ChangeMessage = {
  label: string;
  values?: Readonly<Record<string, string>>;
};
const code = { label: 'Mã' };
const name = { label: 'Tên' };
const status = {
  label: 'Trạng thái',
  values: { active: 'Đang hoạt động', inactive: 'Ngưng hoạt động' },
};
const roomStatus = {
  label: 'Trạng thái',
  values: {
    available: 'Sẵn sàng cho thuê',
    pending_move_in: 'Chờ nhận phòng',
    occupied: 'Đang có người ở',
    inactive: 'Ngưng hoạt động',
  },
};
const presence = { set: 'Có ghi nhận', unset: 'Không có nội dung' };
const isActive = {
  label: 'Trạng thái hoạt động',
  values: { True: 'Đang hoạt động', False: 'Ngưng hoạt động' },
};
const isGlobalOwner = {
  label: 'Chủ hệ thống',
  values: { True: 'Có', False: 'Không' },
};
const assignments = { label: 'Phân công quyền truy cập' };
const capabilities = { label: 'Quyền' };

/** Only documented action/resource/field combinations receive value translations. */
export const auditChangeMessages: Readonly<
  Record<
    string,
    { resourceType: string; fields: Record<string, ChangeMessage> }
  >
> = {
  'property.create': {
    resourceType: 'Property',
    fields: { Code: code, Status: status },
  },
  'property.update': {
    resourceType: 'Property',
    fields: {
      Name: name,
      Address: { label: 'Địa chỉ', values: presence },
      Description: { label: 'Mô tả', values: presence },
    },
  },
  'property.deactivate': {
    resourceType: 'Property',
    fields: { Status: status },
  },
  'property.reactivate': {
    resourceType: 'Property',
    fields: { Status: status },
  },
  'building.create': {
    resourceType: 'Building',
    fields: { Code: code, Status: status },
  },
  'building.update': { resourceType: 'Building', fields: { Name: name } },
  'building.deactivate': {
    resourceType: 'Building',
    fields: { Status: status },
  },
  'building.reactivate': {
    resourceType: 'Building',
    fields: { Status: status },
  },
  'floor.create': {
    resourceType: 'Floor',
    fields: { Code: code, Status: status },
  },
  'floor.update': {
    resourceType: 'Floor',
    fields: { Name: name, DisplayOrder: { label: 'Thứ tự hiển thị' } },
  },
  'floor.deactivate': { resourceType: 'Floor', fields: { Status: status } },
  'floor.reactivate': { resourceType: 'Floor', fields: { Status: status } },
  'room.create': {
    resourceType: 'Room',
    fields: { Code: code, Status: roomStatus },
  },
  'room.update': {
    resourceType: 'Room',
    fields: {
      TypeLabel: { label: 'Loại phòng' },
      Area: { label: 'Diện tích' },
      CurrentRentalAmount: { label: 'Giá thuê hiện tại' },
      Capacity: { label: 'Sức chứa' },
      BuildingId: { label: 'ID tòa nhà' },
      FloorId: { label: 'ID tầng' },
    },
  },
  'room.deactivate': { resourceType: 'Room', fields: { Status: roomStatus } },
  'room.reactivate': { resourceType: 'Room', fields: { Status: roomStatus } },
  'identity.bootstrap_owner': {
    resourceType: 'User',
    fields: { IsActive: isActive, Role: { label: 'Vai trò' } },
  },
  'identity.user.create': {
    resourceType: 'User',
    fields: {
      IsActive: isActive,
      IsGlobalOwner: isGlobalOwner,
      Profile: {
        label: 'Hồ sơ',
        values: { Created: 'Đã tạo (nội dung rút gọn)' },
      },
      Assignments: assignments,
    },
  },
  'identity.user.profile.update': {
    resourceType: 'User',
    fields: {
      DisplayName: {
        label: 'Tên hiển thị',
        values: { Changed: 'Đã thay đổi (nội dung rút gọn)' },
      },
    },
  },
  'identity.user.status.set': {
    resourceType: 'User',
    fields: { IsActive: isActive },
  },
  'access.user.replace': {
    resourceType: 'User',
    fields: { IsGlobalOwner: isGlobalOwner, Assignments: assignments },
  },
  'access.property.replace': {
    resourceType: 'User',
    fields: {
      RoleId: { label: 'ID vai trò' },
      Grants: { label: 'Quyền bổ sung' },
    },
  },
  'access.development.reset': {
    resourceType: 'User',
    fields: { DeactivatedStaffIds: { label: 'ID nhân viên ngưng hoạt động' } },
  },
  'access.role.create': {
    resourceType: 'Role',
    fields: { Capabilities: capabilities },
  },
  'access.role.capabilities.set': {
    resourceType: 'Role',
    fields: { Capabilities: capabilities, IsActive: isActive },
  },
};
