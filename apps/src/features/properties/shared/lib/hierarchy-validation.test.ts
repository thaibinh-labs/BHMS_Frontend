import { hierarchyFieldError } from '@/features/properties/shared/lib/hierarchy-validation';

test.each([
  ['name', 'Required', 'Tên là bắt buộc.'],
  ['code', "'Code' must not be empty.", 'Mã là bắt buộc.'],
  ['name', 'Thông tin này là bắt buộc.', 'Tên là bắt buộc.'],
  ['address', 'Tối đa 500 ký tự.', 'Địa chỉ không được vượt quá 500 ký tự.'],
  [
    'name',
    "'Name' must be 200 characters or fewer.",
    'Tên không được vượt quá 200 ký tự.',
  ],
  ['code', 'Already used', 'Mã đã được sử dụng trong phạm vi này.'],
  [
    'reason',
    'Control characters are not allowed',
    'Lý do không được chứa ký tự điều khiển.',
  ],
  [
    'description',
    'An unknown server validation message',
    'Mô tả không hợp lệ. Vui lòng kiểm tra lại.',
  ],
  [
    'displayOrder',
    'Expected integer',
    'Thứ tự hiển thị phải là số nguyên từ 0 đến 2147483647.',
  ],
  [
    'displayOrder',
    'Number must be greater than or equal to 0',
    'Thứ tự hiển thị phải nằm trong khoảng từ 0 đến 2147483647.',
  ],
])('localizes %s validation: %s', (field, message, expected) => {
  expect(hierarchyFieldError(field, message)).toBe(expected);
});
