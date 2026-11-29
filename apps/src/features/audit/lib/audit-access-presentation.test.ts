import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';

import type { AuditChange, AuditReference } from '../api/audit-contracts';

import { buildAuditChangeRows } from './audit-access-presentation';

const P = '11111111-1111-4111-8111-111111111111';
const Q = '22222222-2222-4222-8222-222222222222';
const R = '33333333-3333-4333-8333-333333333333';
const base = auditFixtureDetails[0].event;

const event = (
  action: string,
  type = 'User',
  propertyId: string | null = null,
) => ({
  ...base,
  action,
  outcome: 'Succeeded',
  property: propertyId ? { id: propertyId, current: null } : null,
  resource: { ...base.resource, type, id: R },
});

const references: AuditReference[] = [
  {
    type: 'Property',
    id: P,
    propertyId: P,
    current: { code: 'P1', name: 'Riverside' },
  },
  {
    type: 'Property',
    id: Q,
    propertyId: Q,
    current: { code: 'P2', name: 'Garden' },
  },
];

const change = (
  name: string,
  before: string | null,
  after: string | null,
): AuditChange => ({ name, before, after, isRedacted: false });

test('assignments show the Property identity and the role label beside the exact raw evidence', () => {
  const prior = `${P}:CashierAccountant:`;
  const next = `${prior};${Q}:Manager:`;
  const changes = [
    change('Assignments', prior, next),
    change('IsGlobalOwner', 'False', 'True'),
  ];
  const result = buildAuditChangeRows(
    event('access.user.replace'),
    changes,
    references,
  );
  expect(result.hasCurrentLabels).toBe(true);
  expect(result.rows[0].before).toEqual({
    kind: 'assignments',
    items: [
      {
        property: {
          id: P,
          label: 'Riverside',
          code: 'P1',
          isCurrent: true,
        },
        role: 'Thu ngân/Kế toán',
      },
    ],
  });
  expect(result.rows[0].after).toMatchObject({
    kind: 'assignments',
    items: [
      { property: { label: 'Riverside' }, role: 'Thu ngân/Kế toán' },
      { property: { label: 'Garden' }, role: 'Quản lý' },
    ],
  });
  expect(result.rows[1]).toMatchObject({
    label: 'Chủ hệ thống',
    before: { kind: 'text', text: 'Không' },
    after: { kind: 'text', text: 'Có' },
  });
  expect(result.technicalRows).toEqual([
    { rowId: '0', name: 'Assignments', before: prior, after: next },
  ]);
});

test('distinguishes an absent value from an empty assignment list', () => {
  const result = buildAuditChangeRows(
    event('identity.user.create'),
    [change('Assignments', null, '')],
    references,
  );
  expect(result.rows[0].before).toEqual({
    kind: 'text',
    text: 'Không ghi nhận',
  });
  expect(result.rows[0].after).toEqual({
    kind: 'text',
    text: 'Không có phân công khu trọ',
  });
  expect(result.technicalRows).toEqual([]);
  expect(result.hasCurrentLabels).toBe(false);
});

test.each([
  'not-an-assignment',
  `${P}:Manager`,
  `${P}:Manager:audit.read`,
  `${P}:Owner:`,
  `${P}:${R}:`,
  `${P}:Manager:;`,
  `${P}:Manager:;${P}:CashierAccountant:`,
  '00000000-0000-0000-0000-000000000000:Manager:',
  'Property: Riverside; Role: Manager',
])(
  'preserves both raw sides and omits derived metadata when malformed: %s',
  (bad) => {
    const recorded = change('Assignments', `${P}:Manager:`, bad);
    const result = buildAuditChangeRows(
      event('access.user.replace'),
      [recorded],
      references,
    );
    expect(result.rows[0].before).toEqual({
      kind: 'text',
      text: recorded.before,
    });
    expect(result.rows[0].after).toEqual({ kind: 'text', text: bad });
    expect(result.technicalRows).toEqual([]);
    expect(result.hasCurrentLabels).toBe(false);
  },
);

test('masked and unsupported evidence contributes no technical values or current-name notice', () => {
  const recorded = change('Assignments', null, `${P}:Manager:`);
  const hidden = buildAuditChangeRows(
    event('access.user.replace'),
    [{ ...recorded, isRedacted: true }],
    references,
  );
  expect(hidden.rows[0]).toMatchObject({
    before: { text: 'Nội dung thay đổi được ẩn.' },
    after: { text: 'Được ẩn' },
  });
  expect(hidden.technicalRows).toEqual([]);
  expect(hidden.hasCurrentLabels).toBe(false);

  for (const summary of [
    event('future.action'),
    event('access.user.replace', 'Property'),
    event('access.user.replace', 'User', P),
    { ...event('access.user.replace'), outcome: 'Denied' },
  ]) {
    const result = buildAuditChangeRows(summary, [recorded], references);
    expect(result.rows[0].after).toEqual({
      kind: 'text',
      text: recorded.after,
    });
    expect(result.technicalRows).toEqual([]);
  }
});

test('missing and ambiguous Property references use recorded IDs without a fabricated name', () => {
  const recorded = [change('Assignments', null, `${P}:Manager:`)];
  const summary = event('access.user.replace');
  const missing = buildAuditChangeRows(summary, recorded);
  expect(missing.rows[0].after).toMatchObject({
    items: [{ property: { label: `ID: ${P}`, isCurrent: false } }],
  });
  const ambiguous = buildAuditChangeRows(summary, recorded, [
    references[0],
    { ...references[0], current: { code: null, name: 'Conflicting name' } },
  ]);
  expect(ambiguous.rows[0].after).toEqual(missing.rows[0].after);
});

test('Property names have no artificial quotes and controls are visibly escaped', () => {
  const result = buildAuditChangeRows(
    event('access.user.replace'),
    [change('Assignments', null, `${P.toUpperCase()}:Manager:`)],
    [
      {
        ...references[0],
        current: { code: null, name: 'Khu "A"\n\nVai trò: forged‮' },
      },
    ],
  );
  expect(result.rows[0].after).toMatchObject({
    items: [
      { property: { label: 'Khu "A"\\u000a\\u000aVai trò: forged\\u202e' } },
    ],
  });
});

test('unrelated scalar rows and unchanged rows remain in original order', () => {
  const recorded = [
    change('IsGlobalOwner', 'False', 'False'),
    change('IsGlobalOwner', 'False', 'True'),
  ];
  const result = buildAuditChangeRows(event('access.user.replace'), recorded);
  expect(result.rows.map((row) => row.rowId)).toEqual(['0', '1']);
  expect(result.rows[0].before).toEqual(result.rows[0].after);
  expect(result.rows[1].after).toEqual({ kind: 'text', text: 'Có' });
  expect(result.technicalRows).toEqual([]);
});
