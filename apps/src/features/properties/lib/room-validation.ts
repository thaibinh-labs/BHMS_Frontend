import { normalizeFieldPath } from '@/lib/form-feedback';

const names: Record<string, string> = {
  code: 'Mã phòng',
  typelabel: 'Loại phòng',
  area: 'Diện tích',
  currentrentalamount: 'Giá thuê',
  capacity: 'Sức chứa',
  buildingid: 'Tòa nhà',
  floorid: 'Tầng',
  status: 'Trạng thái',
  reason: 'Lý do',
  version: 'Phiên bản dữ liệu',
};
export const roomFieldName = (field: string) => {
  const key = normalizeFieldPath(field).split('.').pop()?.toLowerCase() ?? '';
  return (
    (
      {
        typelabel: 'typeLabel',
        currentrentalamount: 'currentRentalAmount',
        buildingid: 'buildingId',
        floorid: 'floorId',
      } as Record<string, string>
    )[key] ?? key
  );
};
export const roomFieldError = (field: string, message: string) => {
  const name = names[field.toLowerCase()] ?? 'Thông tin';
  if (/duplicate|already|unique/i.test(message))
    return `${name} đã được sử dụng trong khu trọ này.`;
  if (/required|must not be empty|bắt buộc/i.test(message))
    return `${name} là bắt buộc.`;
  return `${name} không hợp lệ. Vui lòng kiểm tra lại.`;
};

export const roomFieldErrors = (
  errors: Record<string, string[]>,
  code?: string,
) => {
  const result = Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => {
      const name = roomFieldName(field);
      return [name, roomFieldError(name, messages.join(' '))];
    }),
  );
  if (code === 'duplicate_resource')
    result.code = 'Mã phòng đã được sử dụng trong khu trọ này.';
  return result;
};
