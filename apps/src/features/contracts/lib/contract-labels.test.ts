import { expect, test } from 'vitest';

import { createAppI18n, translatorFor } from '@/lib/i18n/instance';

import {
  chargeStartBasisValues,
  contractStatusValues,
  roomStatusValues,
} from '../api/contract-contracts';

import {
  chargeStartBasisLabel,
  contractDepositState,
  contractStatusLabel,
  contractStatusTone,
  depositStateLabel,
  depositStateTone,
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

test('the deposit state follows the agreed amount and the live record', () => {
  const state = (agreed: string | null, ...statuses: string[]) =>
    contractDepositState({
      terms: { agreedDepositAmount: agreed },
      deposits: statuses.map((status) => ({ status })),
    } as never);

  expect(state(null)).toBe('unset');
  expect(state('0')).toBe('none');
  expect(state('3000000')).toBe('notCollected');
  // A voided record counts as never collected.
  expect(state('3000000', 'voided')).toBe('notCollected');
  expect(state('3000000', 'voided', 'collected')).toBe('collected');
  expect(state('3000000', 'held')).toBe('held');
  expect(depositStateLabel('held', vi)).toBe('Đang giữ');
  expect(depositStateTone('notCollected')).toBe('warning');
});
