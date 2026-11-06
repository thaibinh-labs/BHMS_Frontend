const labels: Record<string, string> = {
  code: 'Mã',
  name: 'Tên',
  address: 'Địa chỉ',
  description: 'Mô tả',
  displayOrder: 'Thứ tự hiển thị',
  reason: 'Lý do',
  version: 'Phiên bản dữ liệu',
};

/** Localize the form boundary without changing transport contract validation. */
export const hierarchyFieldError = (field: string, message: string) => {
  const label = labels[field] ?? 'Thông tin';

  if (field === 'displayOrder') {
    if (/greater|less|minimum|maximum|range|2147483647/i.test(message))
      return 'Thứ tự hiển thị phải nằm trong khoảng từ 0 đến 2147483647.';

    return 'Thứ tự hiển thị phải là số nguyên từ 0 đến 2147483647.';
  }

  if (
    /required|must not be empty|nonempty|at least 1|Thông tin này là bắt buộc/i.test(
      message,
    )
  )
    return `${label} là bắt buộc.`;
  if (/already|duplicate|unique/i.test(message))
    return `${label} đã được sử dụng trong phạm vi này.`;
  const limit =
    message.match(
      /(?:at most|maximum|max length|fewer than|Tối đa)\s*(\d+)/i,
    ) ?? message.match(/(\d+) characters or fewer/i);
  if (limit) return `${label} không được vượt quá ${limit[1]} ký tự.`;
  if (/control character|Không được chứa ký tự điều khiển/i.test(message))
    return `${label} không được chứa ký tự điều khiển.`;

  return `${label} không hợp lệ. Vui lòng kiểm tra lại.`;
};
