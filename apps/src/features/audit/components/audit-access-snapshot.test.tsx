import { within } from '@testing-library/react';

import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { screen, userEvent, view } from '@/testing/test-utils';

import { AuditAccessSnapshot } from './audit-access-snapshot';

test('opens existing permission labels in a sheet and resets for a different event', async () => {
  const detail = auditFixtureDetails[1];
  const { rerender } = view(<AuditAccessSnapshot detail={detail} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Chi tiết quyền' }));
  expect(screen.getByText('Owner')).toBeVisible();
  expect(screen.getByText('Khu trọ · Quản lý')).toBeVisible();
  expect(
    screen
      .getAllByRole('listitem')
      .find((item) => item.classList.contains('text-primary')),
  ).toHaveTextContent('Quản lý');
  expect(screen.queryByText('property.manage')).not.toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Chi tiết quyền' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Chi tiết quyền' }));
  expect(
    screen.queryByText(detail.actorAccessSnapshot.roles[0].id),
  ).not.toBeInTheDocument();
  rerender(<AuditAccessSnapshot detail={auditFixtureDetails[2]} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('preserves unknown keys and does not infer a required permission from action', async () => {
  const detail = {
    ...auditFixtureDetails[1],
    requiredCapability: 'future.required',
    actorAccessSnapshot: {
      ...auditFixtureDetails[1].actorAccessSnapshot,
      capabilities: ['future.permission', 'property.manage'],
    },
  };
  view(<AuditAccessSnapshot detail={detail} />);
  await userEvent.click(screen.getByRole('button', { name: 'Chi tiết quyền' }));
  expect(screen.getByText('future.required')).toBeVisible();
  expect(screen.getByText('future.permission')).toBeVisible();
  expect(
    screen
      .getAllByRole('listitem')
      .some((item) => item.classList.contains('text-primary')),
  ).toBe(false);
});

test('redaction remains visible while collapsed and empty snapshots retain their meaning', async () => {
  view(
    <AuditAccessSnapshot
      detail={{
        ...auditFixtureDetails[4],
        requiredCapability: null,
        actorAccessSnapshot: {
          ...auditFixtureDetails[4].actorAccessSnapshot,
          roles: [],
        },
      }}
    />,
  );
  expect(
    screen.getByText('Một phần thông tin quyền đã được ẩn.'),
  ).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Chi tiết quyền' }));
  expect(
    screen.getByText('Không có vai trò được phép hiển thị.'),
  ).toBeVisible();
  expect(screen.getByText('Không có quyền được phép hiển thị.')).toBeVisible();
  expect(
    within(screen.getByRole('dialog')).getByText('Không ghi nhận'),
  ).toBeVisible();
});

test('localized close action dismisses the sheet and removing evidence unmounts its portal', async () => {
  const { unmount } = view(
    <AuditAccessSnapshot detail={auditFixtureDetails[1]} />,
  );
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Chi tiết quyền' });
  await user.click(trigger);
  await user.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  unmount();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
