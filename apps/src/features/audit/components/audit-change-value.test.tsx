import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { screen, view } from '@/testing/test-utils';

import type { AuditReference } from '../api/audit-contracts';
import { buildAuditChangeRows } from '../lib/audit-access-presentation';

import { AuditChangeValue } from './audit-change-value';

const P = '11111111-1111-4111-8111-111111111111';
const Q = '22222222-2222-4222-8222-222222222222';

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
];

const values = (after = '', raw = `${P}:Manager:`, names = references) =>
  buildAuditChangeRows(
    event,
    [{ name: 'Assignments', before: raw, after, isRedacted: false }],
    names,
  ).rows[0];

test('shows the Property and role without quotes, IDs or repeated current-name notices', () => {
  const { container } = view(<AuditChangeValue value={values().before} />);
  expect(screen.getByText('ACB Home', { exact: true })).toBeVisible();
  expect(screen.getByText('Home1', { exact: true })).toBeVisible();
  expect(screen.getByText('Vai trò', { exact: true })).toBeVisible();
  expect(screen.getByText('Quản lý', { exact: true })).toBeVisible();
  expect(container).not.toHaveTextContent(P);
  expect(container).not.toHaveTextContent('Manager');
  expect(container).not.toHaveTextContent('tên hiện tại');
  expect(container).not.toHaveTextContent('"ACB Home"');
});

test('keeps the recorded empty After state as a readable value', () => {
  view(<AuditChangeValue value={values().after} />);
  expect(screen.getByText('Không có phân công khu trọ')).toBeVisible();
});

test('multiple assignments retain missing-name IDs as usable fallbacks', () => {
  view(
    <AuditChangeValue
      value={values('', `${P}:Manager:;${Q}:CashierAccountant:`).before}
    />,
  );
  expect(screen.getByText('ACB Home')).toBeVisible();
  expect(screen.getByText(`ID: ${Q}`, { exact: true })).toBeVisible();
  expect(screen.getByText('Thu ngân/Kế toán', { exact: true })).toBeVisible();
});

test('long names remain complete and render as safe text', () => {
  const name = '<img src=x onerror=alert(1)> ' + 'Tên dài '.repeat(40);
  const row = values('', `${P}:Manager:`, [
    { ...references[0], current: { code: 'Home1', name } },
  ]);
  const { container } = view(<AuditChangeValue value={row.before} />);
  expect(container).toHaveTextContent(name, { normalizeWhitespace: false });
  expect(container.querySelector('img')).toBeNull();
});
