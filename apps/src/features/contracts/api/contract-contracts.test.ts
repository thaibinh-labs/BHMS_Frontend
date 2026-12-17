// @vitest-environment node
import { expect, test } from 'vitest';

import {
  contractCreateSchema,
  attachmentFileProblem,
  contractActivateSchema,
  contractCancelSchema,
  contractCloseSchema,
  contractMoveInSchema,
  contractParticipantsSchema,
  depositRecordSchema,
  depositVoidSchema,
  contractPageSchema,
  contractSchema,
  contractSearchSchema,
  contractUpdateSchema,
  isEmptySearch,
} from './contract-contracts';

const roomId = '123e4567-e89b-42d3-a456-426614174001';
const tenantId = '123e4567-e89b-42d3-a456-426614174002';
const propertyId = '123e4567-e89b-42d3-a456-426614174000';
const id = '123e4567-e89b-42d3-a456-426614174003';

const detail = {
  id,
  propertyId,
  code: 'HD-TRO01-0007',
  status: 'draft',
  version: '3',
  createdAt: '2026-11-22T03:00:00+00:00',
  roomId,
  roomCode: '101',
  startDate: '2026-12-01',
  plannedEndDate: null,
  roomStatus: 'available',
  roomCapacity: 2,
  occupantCount: 0,
  signedOn: null,
  signedAt: null,
  movedInOn: null,
  actualEndDate: null,
  closureReason: null,
  closedAt: null,
  cancelReason: null,
  cancelledAt: null,
  activationBlockers: [],
  handoverMeters: [],
  terms: {
    rentAmount: '9223372036854775807',
    currency: 'VND',
    billingCycle: 'monthly',
    billingDay: null,
    chargeStartBasis: null,
    agreedDepositAmount: null,
    textTerms: null,
    note: null,
  },
  termsLocked: false,
  deposits: [],
  attachments: [],
  missingTerms: ['BillingDay', 'ChargeStartBasis', 'AgreedDepositAmount'],
  primaryHolderPhone: '0900000000',
};

const create = {
  roomId,
  startDate: '2026-12-01',
  plannedEndDate: '',
  primaryContractHolderTenantId: tenantId,
  rentAmount: '3.000.000',
  billingDay: '',
  chargeStartBasis: '',
  agreedDepositAmount: '',
  textTerms: '',
  note: '',
};

test('create turns blanks into null and money into whole numbers', () => {
  expect(contractCreateSchema.parse(create)).toEqual({
    roomId,
    startDate: '2026-12-01',
    plannedEndDate: null,
    primaryContractHolderTenantId: tenantId,
    rentAmount: 3000000,
    billingDay: null,
    chargeStartBasis: null,
    agreedDepositAmount: null,
    textTerms: null,
    note: null,
  });
});

test('parsing the output again gives the same output, so the API layer can re-check it', () => {
  const once = contractCreateSchema.parse({
    ...create,
    billingDay: '15',
    agreedDepositAmount: '0',
    chargeStartBasis: 'actual_move_in',
  });

  expect(contractCreateSchema.parse(once)).toEqual(once);
  expect(once.agreedDepositAmount).toBe(0);
});

test('a blank rent is left for the server to copy from the Room', () => {
  expect(
    contractCreateSchema.parse({ ...create, rentAmount: '' }).rentAmount,
  ).toBeNull();
});

test('money must be a whole, safe amount', () => {
  for (const rentAmount of ['12.5a', '-1', 'abc', '9007199254740993'])
    expect(
      contractCreateSchema.safeParse({ ...create, rentAmount }).success,
    ).toBe(false);
});

test('billing day is 1 to 31 and the planned end is not before the start', () => {
  for (const billingDay of ['0', '32', 'x', '1.5'])
    expect(
      contractCreateSchema.safeParse({ ...create, billingDay }).success,
    ).toBe(false);
  expect(
    contractCreateSchema.safeParse({ ...create, billingDay: '31' }).success,
  ).toBe(true);
  expect(
    contractCreateSchema.safeParse({ ...create, plannedEndDate: '2026-11-30' })
      .success,
  ).toBe(false);
  // Equal is allowed.
  expect(
    contractCreateSchema.safeParse({ ...create, plannedEndDate: '2026-12-01' })
      .success,
  ).toBe(true);
});

test('an impossible calendar date is refused', () => {
  expect(
    contractCreateSchema.safeParse({ ...create, startDate: '2026-02-30' })
      .success,
  ).toBe(false);
});

test('update is a full replace: the rent and the version are required', () => {
  const body = {
    roomId,
    startDate: '2026-12-01',
    plannedEndDate: '',
    rentAmount: '3000000',
    billingDay: '5',
    chargeStartBasis: 'contract_start',
    agreedDepositAmount: '3000000',
    textTerms: '',
    note: '',
    version: 3,
  };

  expect(contractUpdateSchema.parse(body)).toMatchObject({
    rentAmount: 3000000,
    agreedDepositAmount: 3000000,
    version: 3,
  });
  expect(
    contractUpdateSchema.safeParse({ ...body, rentAmount: '' }).success,
  ).toBe(false);
  expect(
    contractUpdateSchema.safeParse({ ...body, version: undefined }).success,
  ).toBe(false);
});

test('search criteria are trimmed, blank means none, and the end is not before the start', () => {
  const none = contractSearchSchema.parse({});

  expect(none).toMatchObject({ page: 1, pageSize: 20, code: null });
  expect(isEmptySearch(none)).toBe(true);
  expect(
    contractSearchSchema.parse({ code: '  HD-1 ', holderName: '   ' }),
  ).toMatchObject({ code: 'HD-1', holderName: null });
  expect(
    contractSearchSchema.safeParse({
      startFrom: '2026-12-01',
      startTo: '2026-11-01',
    }).success,
  ).toBe(false);
  expect(contractSearchSchema.safeParse({ pageSize: 101 }).success).toBe(false);
});

test('the detail keeps an amount beyond the safe range exact', () => {
  expect(contractSchema.parse(detail).terms.rentAmount).toBe(
    '9223372036854775807',
  );
});

test('members and occupants are absent for a reader without contract.manage', () => {
  const cashier = contractSchema.parse(detail);

  expect('members' in cashier).toBe(false);
  expect('occupants' in cashier).toBe(false);

  const manager = contractSchema.parse({
    ...detail,
    members: [
      {
        tenantId,
        fullName: 'Nguyễn Văn An',
        phone: null,
        email: null,
        role: 'primary_contract_holder',
        isPrimary: true,
      },
    ],
    occupants: [],
  });

  expect(manager.members).toHaveLength(1);
  expect(manager.occupants).toEqual([]);
});

test('an unknown status or Room status is refused, an unknown blocker is kept', () => {
  expect(
    contractSchema.safeParse({ ...detail, status: 'expiring' }).success,
  ).toBe(false);
  expect(
    contractSchema.safeParse({ ...detail, roomStatus: 'closed' }).success,
  ).toBe(false);
  expect(
    contractSchema.parse({ ...detail, activationBlockers: ['new_blocker'] })
      .activationBlockers,
  ).toEqual(['new_blocker']);
});

test('the list shows the phone alone when the holder name is hidden', () => {
  const page = contractPageSchema.parse({
    items: [
      {
        id,
        code: 'HD-TRO01-0007',
        roomId,
        roomCode: '101',
        status: 'active',
        startDate: '2026-12-01',
        plannedEndDate: null,
        rentAmount: 3000000,
        holderName: null,
        holderPhone: '0900000000',
        version: 4,
      },
    ],
    totalCount: 1,
    page: 1,
    pageSize: 20,
  });

  expect(page.items[0]).toMatchObject({
    holderName: null,
    holderPhone: '0900000000',
    rentAmount: '3000000',
  });
});

test('participants default an occupant start to null and need every member and the version', () => {
  const body = {
    primaryContractHolderTenantId: tenantId,
    coTenantIds: [],
    occupants: [{ tenantId, plannedStartDate: '' }],
    version: 2,
  };

  expect(contractParticipantsSchema.parse(body).occupants[0]).toEqual({
    tenantId,
    plannedStartDate: null,
  });
  expect(
    contractParticipantsSchema.safeParse({ ...body, coTenantIds: undefined })
      .success,
  ).toBe(false);
  expect(
    contractParticipantsSchema.safeParse({ ...body, version: undefined })
      .success,
  ).toBe(false);
});

test('a deposit needs a date that is not in the future, and a reference for a bank transfer', () => {
  const cash = {
    amount: '3.000.000',
    collectedOn: '2026-11-20',
    method: 'cash',
    reference: '',
  };

  expect(depositRecordSchema.parse(cash)).toEqual({
    amount: 3000000,
    collectedOn: '2026-11-20',
    method: 'cash',
    reference: null,
  });
  expect(
    depositRecordSchema.safeParse({ ...cash, collectedOn: '2999-01-01' })
      .success,
  ).toBe(false);
  expect(
    depositRecordSchema.safeParse({ ...cash, method: 'bank_transfer' }).success,
  ).toBe(false);
  expect(
    depositRecordSchema.safeParse({
      ...cash,
      method: 'bank_transfer',
      reference: 'FT123',
    }).success,
  ).toBe(true);
  expect(
    depositRecordSchema.safeParse({ ...cash, method: 'card' }).success,
  ).toBe(false);
});

test('a void reason is one required line of at most 500 characters', () => {
  expect(depositVoidSchema.safeParse({ reason: '  ' }).success).toBe(false);
  expect(depositVoidSchema.safeParse({ reason: 'a\nb' }).success).toBe(false);
  expect(depositVoidSchema.safeParse({ reason: 'x'.repeat(501) }).success).toBe(
    false,
  );
  expect(depositVoidSchema.parse({ reason: ' Ghi sai ' }).reason).toBe(
    'Ghi sai',
  );
});

test('a file is checked by size and extension before any upload', () => {
  const ok = { name: 'scan.PDF', size: 1024 };

  expect(attachmentFileProblem(ok)).toBeNull();
  expect(attachmentFileProblem({ name: 'scan.heic', size: 1 })).toBeNull();
  expect(attachmentFileProblem({ ...ok, size: 0 })).toBe('empty');
  expect(attachmentFileProblem({ ...ok, size: 10 * 1024 * 1024 + 1 })).toBe(
    'tooLarge',
  );
  expect(attachmentFileProblem({ name: 'notes.txt', size: 5 })).toBe(
    'unsupported',
  );
});

test('activation needs a signed date that is not in the future and an optional move-in day', () => {
  const body = { signedOn: '2026-11-20', moveInDate: '', version: 5 };

  expect(contractActivateSchema.parse(body)).toEqual({
    signedOn: '2026-11-20',
    moveInDate: null,
    version: 5,
  });
  expect(
    contractActivateSchema.parse({ ...body, moveInDate: '2026-11-21' })
      .moveInDate,
  ).toBe('2026-11-21');
  expect(
    contractActivateSchema.safeParse({ ...body, signedOn: '2999-01-01' })
      .success,
  ).toBe(false);
  expect(
    contractActivateSchema.safeParse({ ...body, moveInDate: '2999-01-01' })
      .success,
  ).toBe(false);
  expect(
    contractActivateSchema.safeParse({ ...body, version: 0 }).success,
  ).toBe(false);
});

test('a move-in needs its day', () => {
  expect(
    contractMoveInSchema.safeParse({ moveInDate: '', version: 1 }).success,
  ).toBe(false);
  expect(
    contractMoveInSchema.parse({ moveInDate: '2026-11-21', version: 1 }),
  ).toEqual({ moveInDate: '2026-11-21', version: 1 });
});

test('a cancel and a close need one line of reason, and a close needs a Room target and a day', () => {
  expect(
    contractCancelSchema.safeParse({ reason: '', version: 1 }).success,
  ).toBe(false);
  expect(
    contractCancelSchema.safeParse({ reason: 'a\nb', version: 1 }).success,
  ).toBe(false);
  expect(contractCancelSchema.parse({ reason: ' Đổi ý ', version: 2 })).toEqual(
    { reason: 'Đổi ý', version: 2 },
  );

  const close = {
    actualEndDate: '2026-11-20',
    roomTarget: 'available',
    reason: 'Hết thuê',
    version: 8,
  };

  expect(contractCloseSchema.parse(close)).toEqual(close);
  expect(
    contractCloseSchema.safeParse({ ...close, roomTarget: 'occupied' }).success,
  ).toBe(false);
  expect(
    contractCloseSchema.safeParse({ ...close, actualEndDate: '2999-01-01' })
      .success,
  ).toBe(false);
  expect(
    contractCloseSchema.safeParse({ ...close, reason: '  ' }).success,
  ).toBe(false);
});
