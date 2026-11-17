import { createAppI18n, translatorFor } from '@/lib/i18n/instance';

import {
  documentTypeValues,
  genderValues,
  tenantStatusValues,
} from '../api/tenant-contracts';

import {
  documentTypeLabel,
  genderLabel,
  tenantStatusLabel,
} from './tenant-labels';

const vi = translatorFor(createAppI18n('vi'));
const en = translatorFor(createAppI18n('en'));

test('status, Gender and DocumentType have Vietnamese labels', () => {
  expect(
    tenantStatusValues.map((value) => tenantStatusLabel(value, vi)),
  ).toEqual(['Đang hoạt động', 'Ngừng hoạt động']);
  expect(genderValues.map((value) => genderLabel(value, vi))).toEqual([
    'Nam',
    'Nữ',
    'Khác',
    'Không nêu',
  ]);
  expect(
    documentTypeValues.map((value) => documentTypeLabel(value, vi)),
  ).toEqual(['CCCD', 'Hộ chiếu', 'Giấy tờ khác']);
});

test('CCCD stays upper-case in every language', () => {
  expect(documentTypeLabel('CCCD', vi)).toBe('CCCD');
  expect(documentTypeLabel('CCCD', en)).toBe('CCCD');
  expect(genderLabel('male', en)).toBe('Male');
});
