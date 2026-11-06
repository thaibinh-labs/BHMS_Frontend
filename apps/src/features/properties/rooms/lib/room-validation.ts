import {
  roomAreaSchema,
  roomRentSchema,
} from '@/features/properties/api/room-contracts';
import { integerSchema } from '@/lib/api-contracts';
import { normalizeFieldPath } from '@/lib/form-feedback';

/** Normalize only valid numeric drafts; invalid text must remain dirty. */
export const projectRoomNumbers = (value: {
  area: string;
  currentRentalAmount: string;
  capacity: string;
}) => {
  const rent = roomRentSchema.safeParse(value.currentRentalAmount.trim());
  const area = roomAreaSchema.safeParse(value.area.trim() || null);
  const capacity = integerSchema.safeParse(value.capacity.trim());

  return {
    currentRentalAmount: rent.success ? rent.data : value.currentRentalAmount,
    area: area.success
      ? area.data?.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') ?? null
      : value.area,
    capacity:
      capacity.success && capacity.data >= 1 && capacity.data <= 2147483647
        ? capacity.data
        : value.capacity,
  };
};

const names: Record<string, string> = {
  code: 'Mã phòng',
  typelabel: 'Loại phòng',
  area: 'Diện tích',
  currentrentalamount: 'Giá thuê',
  capacity: 'Sức chứa',
  buildingid: 'Tòa nhà',
  floorid: 'Tầng',
  independentonly: 'Bộ lọc phòng độc lập',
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
        independentonly: 'independentOnly',
      } as Record<string, string>
    )[key] ?? key
  );
};

export const roomFieldError = (field: string, message: string) => {
  if (field.toLowerCase() === 'independentonly')
    return 'Không thể lọc phòng độc lập cùng tòa nhà hoặc tầng.';
  if (
    field.toLowerCase() === 'floorid' &&
    /both|together|đầy đủ/i.test(message)
  )
    return 'Chọn đầy đủ tòa nhà và tầng, hoặc để trống cả hai.';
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
