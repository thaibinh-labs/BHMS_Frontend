import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { screen, view } from '@/testing/test-utils';

import type { AuditReference } from '../api/audit-contracts';
import { buildAuditChangeRows } from '../lib/audit-access-presentation';

import { AuditChangeValue } from './audit-change-value';

const P = '11111111-1111-4111-8111-111111111111';
const Q = '22222222-2222-4222-8222-222222222222';
const R = '33333333-3333-4333-8333-333333333333';

const event = {
  ...auditFixtureDetails[0].event,
  action: 'access.user.replace',
  resource: { ...auditFixtureDetails[0].event.resource, type: 'User' },
};

const references: AuditReference[] = [
  {
    type: 'Property',
    id: P,
    propertyId: P,
    current: { code: 'Home1', name: 'ACB Home' },
  },
  {
    type: 'Role',
    id: R,
    propertyId: P,
    current: { code: null, name: 'Manager' },
  },
];

const values = (
  after = '',
  raw = `${P}:${R}:billing.manage`,
  names = references,
) =>
  buildAuditChangeRows(
    event,
    [{ name: 'Assignments', before: raw, after, isRedacted: false }],
    names,
  ).rows[0];

test('shows the screenshot business facts without quotes, resolved IDs, keys or repeated current-name notices', () => {
  const row = values();
  const { container } = view(<AuditChangeValue value={row.before} />);
  expect(screen.getByText('ACB Home', { exact: true })).toBeVisible();
  expect(screen.getByText('Home1', { exact: true })).toBeVisible();
  expect(screen.getByText('Vai trò', { exact: true })).toBeVisible();
  expect(screen.getByText('Manager', { exact: true })).toBeVisible();
  expect(
    screen.getByText('Quản lý · Điện nước và dịch vụ', { exact: true }),
  ).toBeVisible();
  expect(container).not.toHaveTextContent(P);
  expect(container).not.toHaveTextContent(R);
  expect(container).not.toHaveTextContent('billing.manage');
  expect(container).not.toHaveTextContent('tên hiện tại');
  expect(container).not.toHaveTextContent('"ACB Home"');
});

test('keeps the recorded empty After state as a readable value', () => {
  view(<AuditChangeValue value={values().after} />);
  expect(screen.getByText('Không có phân công khu trọ')).toBeVisible();
});

test('multiple assignments retain missing-name IDs and unknown capability keys as usable fallbacks', () => {
  const row = values(
    '',
    `${P}:${R}:billing.manage;${Q}:${R}:future.permission`,
  );
  view(<AuditChangeValue value={row.before} />);
  expect(screen.getByText('ACB Home')).toBeVisible();
  expect(screen.getByText(`ID: ${Q}`, { exact: true })).toBeVisible();
  expect(screen.getByText(`ID: ${R}`, { exact: true })).toBeVisible();
  expect(screen.getByText('future.permission', { exact: true })).toBeVisible();
});

test('long names and capability lists remain complete, and names render as safe text', () => {
  const name = '<img src=x onerror=alert(1)> ' + 'Tên dài '.repeat(40);
  const row = values(
    '',
    `${P}:${R}:${Array.from({ length: 60 }, () => 'invoice.manage').join(',')}`,
    [{ ...references[0], current: { code: 'Home1', name } }, references[1]],
  );
  const { container } = view(<AuditChangeValue value={row.before} />);
  expect(container).toHaveTextContent(name, { normalizeWhitespace: false });
  expect(container.querySelector('img')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(60);
  expect(container).not.toHaveTextContent('invoice.manage');
});

test('standalone Role and staff lists use readable identities without the machine IDs', () => {
  const roleEvent = {
    ...event,
    action: 'access.property.replace',
    property: { id: P, current: null },
  };
  const role = buildAuditChangeRows(
    roleEvent,
    [{ name: 'RoleId', before: R, after: null, isRedacted: false }],
    references,
  ).rows[0];
  const rendered = view(<AuditChangeValue value={role.before} />);
  expect(screen.getByText('Manager')).toBeVisible();
  expect(rendered.container).not.toHaveTextContent(R);
  rendered.unmount();
  const staff = buildAuditChangeRows(
    { ...event, action: 'access.development.reset' },
    [
      {
        name: 'DeactivatedStaffIds',
        before: null,
        after: `${R},${R}`,
        isRedacted: false,
      },
    ],
    [
      {
        type: 'User',
        id: R,
        propertyId: null,
        current: { code: null, name: 'Nhân viên hiện tại' },
      },
    ],
  ).rows[0];
  view(<AuditChangeValue value={staff.after} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getAllByText('Nhân viên hiện tại')).toHaveLength(2);
});
