import { expect, test } from 'vitest';

import { createAppI18n, translatorFor } from '@/lib/i18n/instance';

import {
  chargeStartBasisValues,
  contractStatusValues,
  roomStatusValues,
} from '../api/contract-contracts';

import {
  chargeStartBasisLabel,
  contractStatusLabel,
  contractStatusTone,
  missingTermLabel,
  roomStatusLabel,
} from './contract-labels';

const vi = translatorFor(createAppI18n('vi'));
const en = translatorFor(createAppI18n('en'));

test('every status has a Vietnamese label and a tone', () => {
  expect(
    contractStatusValues.map((value) => contractStatusLabel(value, vi)),
  ).toEqual(['Nháp', 'Chờ ký', 'Đang hiệu lực', 'Đã kết thúc', 'Đã hủy']);
  expect(contractStatusValues.map(contractStatusTone)).toEqual([
    'secondary',
    'information',
    'success',
    'secondary',
    'destructive',
  ]);
});

test('Room statuses and charge start bases are never shown raw', () => {
  for (const status of roomStatusValues)
    expect(roomStatusLabel(status, en)).not.toContain('_');
  for (const basis of chargeStartBasisValues)
    expect(chargeStartBasisLabel(basis, vi)).not.toContain('_');
  expect(roomStatusLabel('pending_move_in', vi)).toBe('Đang chờ dọn vào');
});

test('a term this release does not know is shown by its name', () => {
  expect(missingTermLabel('AgreedDepositAmount', vi)).toBe(
    'Tiền cọc thỏa thuận',
  );
  expect(missingTermLabel('SomethingNew', vi)).toBe('SomethingNew');
});
