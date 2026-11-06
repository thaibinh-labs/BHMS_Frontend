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
  {
    type: 'Role',
    id: R,
    propertyId: P,
    current: { code: null, name: 'Cashier' },
  },
  { type: 'Role', id: R, propertyId: Q, current: null },
  {
    type: 'User',
    id: R,
    propertyId: null,
    current: { code: null, name: 'Current user name' },
  },
];

const change = (
  name: string,
  before: string | null,
  after: string | null,
): AuditChange => ({ name, before, after, isRedacted: false });

test('separates business identities and capabilities from exact raw evidence', () => {
  const prior = `${P}:${R}:billing.manage`;
  const next = `${prior};${Q}:${R}:invoice.manage`;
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
  expect(result.rows).toHaveLength(2);
  expect(result.rows[0].before).toMatchObject({
    kind: 'assignments',
    items: [
      {
        property: { label: 'Riverside', code: 'P1', isCurrent: true },
        role: { label: 'Cashier', code: null, isCurrent: true },
        grants: [
          { key: 'billing.manage', label: 'Quản lý · Điện nước và dịch vụ' },
        ],
      },
    ],
  });
  expect(result.rows[0].after).toMatchObject({
    kind: 'assignments',
    items: [
      { property: { label: 'Riverside' }, role: { label: 'Cashier' } },
      {
        property: { label: 'Garden' },
        role: { label: `ID: ${R}`, isCurrent: false },
      },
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
  expect(changes).toEqual([
    change('Assignments', prior, next),
    change('IsGlobalOwner', 'False', 'True'),
  ]);
});

test.each([
  [
    'identity.user.create',
    'User',
    null,
    'Assignments',
    'Không có phân công khu trọ',
  ],
  ['access.property.replace', 'User', P, 'Grants', 'Không có quyền bổ sung'],
  [
    'access.role.create',
    'Role',
    P,
    'Capabilities',
    'Không có quyền trong vai trò',
  ],
  [
    'access.role.capabilities.set',
    'Role',
    null,
    'Capabilities',
    'Không có quyền trong vai trò',
  ],
  [
    'access.development.reset',
    'User',
    null,
    'DeactivatedStaffIds',
    'Không có nhân viên được ghi nhận',
  ],
])(
  'distinguishes absence and empty %s/%s/%s/%s without an empty disclosure',
  (action, type, propertyId, name, expected) => {
    const result = buildAuditChangeRows(
      event(action!, type!, propertyId),
      [change(name!, null, '')],
      references,
    );
    expect(result.rows[0].before).toEqual({
      kind: 'text',
      text: 'Không ghi nhận',
    });
    expect(result.rows[0].after).toEqual({ kind: 'text', text: expected });
    expect(result.technicalRows).toEqual([]);
    expect(result.hasCurrentLabels).toBe(false);
  },
);

test('Role and staff views use contextual identities while retaining nullable clearing and repeated staff', () => {
  const local = buildAuditChangeRows(
    event('access.property.replace', 'User', P),
    [change('RoleId', R, null)],
    references,
  );
  expect(local.rows[0].label).toBe('Vai trò');
  expect(local.rows[0].before).toMatchObject({
    kind: 'identity',
    identity: { label: 'Cashier' },
  });
  expect(local.rows[0].after).toEqual({ kind: 'text', text: 'Không ghi nhận' });
  const other = buildAuditChangeRows(
    event('access.property.replace', 'User', Q),
    [change('RoleId', null, R)],
    references,
  );
  expect(other.rows[0].after).toMatchObject({
    kind: 'identity',
    identity: { label: `ID: ${R}`, isCurrent: false },
  });
  expect(other.hasCurrentLabels).toBe(false);
  const reset = buildAuditChangeRows(
    event('access.development.reset'),
    [change('DeactivatedStaffIds', null, `${R},${R}`)],
    references,
  );
  expect(reset.rows[0].label).toBe('Nhân viên ngưng hoạt động');
  expect(reset.rows[0].after).toMatchObject({
    kind: 'staff',
    items: [{ label: 'Current user name' }, { label: 'Current user name' }],
  });
});

test('unknown and repeated capability keys retain meaning without an effective access claim', () => {
  const result = buildAuditChangeRows(
    event('access.property.replace', 'User', P),
    [change('Grants', 'future.permission,invoice.manage,invoice.manage', '')],
  );
  expect(result.rows[0].before).toEqual({
    kind: 'capabilities',
    items: [
      { key: 'future.permission', label: 'future.permission' },
      { key: 'invoice.manage', label: 'Quản lý · Hóa đơn' },
      { key: 'invoice.manage', label: 'Quản lý · Hóa đơn' },
    ],
  });
  expect(result.rows[0].after).toEqual({
    kind: 'text',
    text: 'Không có quyền bổ sung',
  });
  expect(result.hasCurrentLabels).toBe(false);
});

test.each([
  'not-an-assignment',
  `${P}:${R}`,
  `${P}:${R}:audit.read;`,
  `${P}:${R}:audit.read;${P}:${R}:`,
  `00000000-0000-0000-0000-000000000000:${R}:`,
  `${P}:${R}:audit.read,,invoice.manage`,
  `${P}:${R}:audit.read\nspoofed`,
  'Property: Riverside; Role: Cashier',
])(
  'preserves both raw sides and omits derived metadata when malformed: %s',
  (bad) => {
    const recorded = change('Assignments', `${P}:${R}:`, bad);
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
  const recorded = change('Assignments', null, `${P}:${R}:`);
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
    event('access.user.replace', 'Role'),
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

test('missing and ambiguous references use recorded IDs without a fabricated name', () => {
  const summary = event('access.property.replace', 'User', P);
  const recorded = change('RoleId', null, R);
  const missing = buildAuditChangeRows(summary, [recorded]);
  expect(missing.rows[0].after).toMatchObject({
    kind: 'identity',
    identity: { label: `ID: ${R}` },
  });
  const ambiguous = buildAuditChangeRows(
    summary,
    [recorded],
    [
      references[2],
      { ...references[2], current: { code: null, name: 'Conflicting name' } },
    ],
  );
  expect(ambiguous.rows[0].after).toEqual(missing.rows[0].after);
});

test('business names have no artificial quotes and controls are visibly escaped', () => {
  const custom = [
    {
      ...references[2],
      current: {
        code: null,
        name: 'Thu ngân "Cashier"\n\nKhu trọ: forged\u202e',
      },
    },
  ];
  const result = buildAuditChangeRows(
    event('access.property.replace', 'User', P),
    [change('RoleId', null, R.toUpperCase())],
    custom,
  );
  expect(result.rows[0].after).toMatchObject({
    kind: 'identity',
    identity: {
      label: 'Thu ngân "Cashier"\\u000a\\u000aKhu trọ: forged\\u202e',
    },
  });
});

test('code-only references remain current and duplicate name/code are not repeated', () => {
  const recorded = [change('RoleId', null, R)];
  const summary = event('access.property.replace', 'User', P);
  const codeOnly = buildAuditChangeRows(summary, recorded, [
    { ...references[2], current: { code: 'R1', name: null } },
  ]);
  expect(codeOnly.rows[0].after).toMatchObject({
    kind: 'identity',
    identity: { label: 'R1', code: null, isCurrent: true },
  });
  const duplicate = buildAuditChangeRows(summary, recorded, [
    { ...references[2], current: { code: 'R1', name: 'R1' } },
  ]);
  expect(duplicate.rows[0].after).toEqual(codeOnly.rows[0].after);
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
