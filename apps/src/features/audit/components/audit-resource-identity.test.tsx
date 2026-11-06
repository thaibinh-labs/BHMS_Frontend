import { act, fireEvent, within } from '@testing-library/react';

import { screen, userEvent, view } from '@/testing/test-utils';

import { AuditResourceIdentity } from './audit-resource-identity';

const selection = {
  type: 'Building',
  id: '10000000-0000-4000-8000-000000000001',
  currentLabel: 'B1 · Tòa A',
};

test('popover reveals full ID, copies it and restores focus on Escape without removing the target', async () => {
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  const remove = vi.fn();
  view(
    <AuditResourceIdentity
      selection={selection}
      typeLabel="Tòa nhà"
      onEdit={vi.fn()}
      onRemove={remove}
    />,
  );
  const trigger = screen.getByRole('button', { name: /Thông tin tài nguyên/ });
  expect(trigger).toHaveTextContent('Tòa nhà: B1 · Tòa A');
  await user.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Tòa nhà: B1 · Tòa A' });
  expect(within(dialog).getByText(selection.id)).toBeVisible();
  expect(
    within(dialog).getByText(/không phải tên tại thời điểm sự kiện/),
  ).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', { name: 'Sao chép ID tài nguyên' }),
  );
  expect(copy).toHaveBeenCalledWith(selection.id);
  expect(within(dialog).getByRole('status')).toHaveTextContent('Đã sao chép');
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(remove).not.toHaveBeenCalled();
});

test('fallback remains identifiable and clipboard failure is announced', async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new Error('Unavailable'),
  );
  view(
    <AuditResourceIdentity
      selection={{ ...selection, currentLabel: null }}
      typeLabel="Tòa nhà"
      onEdit={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  await user.click(
    screen.getByRole('button', { name: /Thông tin tài nguyên/ }),
  );
  expect(screen.getByText('Tòa nhà: ID 10000000…00000001')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Sao chép ID tài nguyên' }),
  );
  expect(screen.getByRole('status')).toHaveTextContent('Không thể sao chép ID');
});

test('resource removal is separate from inspecting or editing its identity', async () => {
  const user = userEvent.setup();
  const remove = vi.fn();
  const edit = vi.fn();
  view(
    <AuditResourceIdentity
      selection={selection}
      typeLabel="Tòa nhà"
      onEdit={edit}
      onRemove={remove}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Xóa ID tài nguyên' }));
  expect(remove).toHaveBeenCalledOnce();
  expect(edit).not.toHaveBeenCalled();
});

test('copy feedback resets after two seconds and repeated copies restart its lifetime', async () => {
  userEvent.setup();
  vi.useFakeTimers();

  try {
    const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    view(
      <AuditResourceIdentity
        selection={selection}
        typeLabel="Tòa nhà"
        onEdit={vi.fn()}
      />,
    );
    const button = screen.getByRole('button', {
      name: 'Sao chép ID tài nguyên',
    });
    const status = screen.getByRole('status', {
      name: 'Trạng thái sao chép ID',
    });
    fireEvent.click(button);
    await act(async () => {
      await Promise.resolve();
    });
    act(() => vi.advanceTimersByTime(1999));
    expect(status).toHaveTextContent('Đã sao chép');
    fireEvent.click(button);
    await act(async () => {
      await Promise.resolve();
    });
    act(() => vi.advanceTimersByTime(1999));
    expect(status).toHaveTextContent('Đã sao chép');
    act(() => vi.advanceTimersByTime(1));
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(button);
    await act(async () => {
      await Promise.resolve();
    });
    expect(copy).toHaveBeenCalledTimes(3);
    expect(copy).toHaveBeenLastCalledWith(selection.id);
  } finally {
    vi.useRealTimers();
  }
});
