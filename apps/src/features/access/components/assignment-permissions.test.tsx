import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { localCapabilityMetadata } from '../lib/access-policy';

import { AssignmentPermissions } from './assignment-permissions';

const defaults = {
  inherited: ['property.read', 'tenant.read'],
  additional: ['tenant.read'],
  metadata: localCapabilityMetadata,
  ready: true,
  ceiling: ['property.read', 'tenant.read', 'tenant.manage'],
  fieldId: 'field-grants',
  errorId: 'grants-error',
};

test('overlapping grants stay removable while inherited access remains read-only', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const { rerender } = render(
    <AssignmentPermissions {...defaults} onChange={onChange} />,
  );
  expect(
    screen.getByText('Từ vai trò: 2 · Bổ sung: 1 · Hiệu lực: 2'),
  ).toBeVisible();
  await user.click(screen.getByText('Quyền từ vai trò (2)'));
  expect(
    within(
      screen.getByRole('region', { name: 'Quyền từ vai trò' }),
    ).queryByRole('checkbox'),
  ).not.toBeInTheDocument();
  await user.click(screen.getByText('Quyền bổ sung (1)'));
  expect(
    screen.queryByRole('checkbox', { name: /property\.read/ }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: /tenant\.read/ }));
  expect(onChange).toHaveBeenCalledWith([]);
  rerender(
    <AssignmentPermissions {...defaults} additional={[]} onChange={onChange} />,
  );
  expect(
    screen.queryByRole('checkbox', { name: /tenant\.read/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText('Từ vai trò: 2 · Bổ sung: 0 · Hiệu lực: 2'),
  ).toBeVisible();
});

test('delegation ceiling prevents new grants without trapping existing explicit grants', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <AssignmentPermissions
      {...defaults}
      additional={['invoice.read']}
      onChange={onChange}
    />,
  );
  await user.click(screen.getByText('Quyền bổ sung (1)'));
  expect(
    screen.getByRole('checkbox', { name: /invoice\.manage/ }),
  ).toBeDisabled();
  expect(
    screen.getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toBeEnabled();
  await user.click(screen.getByRole('checkbox', { name: /invoice\.read/ }));
  expect(onChange).toHaveBeenCalledWith([]);
});

test.each([{ ready: false }, { disabled: true }])(
  'unavailable assignment prevents editing: %j',
  async (state) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <AssignmentPermissions {...defaults} {...state} onChange={onChange} />,
    );
    await user.click(screen.getByText('Quyền bổ sung (1)'));
    const grant = screen.getByRole('checkbox', { name: /tenant\.manage/ });
    expect(grant).toBeDisabled();
    await user.click(grant);
    expect(onChange).not.toHaveBeenCalled();
  },
);

test('inline errors open the disclosure and describe its input group and controls', () => {
  const onChange = vi.fn();
  const { rerender } = render(
    <AssignmentPermissions {...defaults} onChange={onChange} />,
  );
  rerender(
    <AssignmentPermissions
      {...defaults}
      error="Quyền không hợp lệ."
      onChange={onChange}
    />,
  );
  expect(screen.getByRole('alert')).toBeVisible();
  expect(
    screen.getByRole('group', { name: 'Quyền bổ sung' }),
  ).toHaveAccessibleDescription('Quyền không hợp lệ.');
  expect(
    screen.getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toHaveAttribute('aria-invalid', 'true');
});
