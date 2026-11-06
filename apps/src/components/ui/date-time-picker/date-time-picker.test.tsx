import { act } from '@testing-library/react';
import { useState } from 'react';

import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { DateTimePicker } from './date-time-picker';

beforeEach(() => {
  // Match real browsers: RAF callbacks and performance.now share a clock origin.
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) =>
    window.setTimeout(() => callback(performance.now()), 16),
  );
  vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) =>
    window.clearTimeout(id),
  );
});
afterEach(() => vi.restoreAllMocks());

const Example = () => {
  const [value, setValue] = useState('2024-02-28T16:45');

  return (
    <DateTimePicker
      label="Từ thời điểm"
      name="from"
      timeZone="Asia/Ho_Chi_Minh"
      value={value}
      onValueChange={setValue}
    />
  );
};

test('calendar keyboard selection preserves wall-clock time across leap day and restores focus', async () => {
  view(<Example />);
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Chọn từ thời điểm' });
  await user.click(trigger);
  expect(screen.getByRole('button', { name: /28 tháng 2/ })).toHaveFocus();
  await user.keyboard('{ArrowRight}{Enter}');
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2024-02-29T16:45');
  await user.keyboard('{ArrowRight}{Enter}');
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2024-03-01T16:45');
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('grid')).not.toBeInTheDocument();
});

test('month navigation and time entry do not change the date unexpectedly', async () => {
  view(<Example />);
  const user = userEvent.setup({ delay: 35 });
  await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
  await user.click(screen.getByRole('button', { name: 'Tháng sau' }));
  expect(screen.getByRole('grid', { name: 'Tháng 3, 2024' })).toBeVisible();
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2024-02-28T16:45');
  const hour = screen.getByRole('listbox', { name: 'Giờ (24 giờ)' });
  const minute = screen.getByRole('listbox', { name: 'Phút' });
  act(() => hour.focus());
  expect(hour).toHaveFocus();
  await user.keyboard('09');
  await waitFor(
    () =>
      expect(
        screen.getByRole('listbox', { name: 'Giờ (24 giờ)' }),
      ).toHaveAttribute('data-wheel-value', '09'),
    { timeout: 2000 },
  );
  act(() => minute.focus());
  await user.keyboard('30');
  await waitFor(
    () =>
      expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
        '2024-02-28T09:30',
      ),
    { timeout: 2500 },
  );
  await user.click(screen.getByRole('button', { name: 'Xong' }));
  expect(
    screen.getByRole('button', { name: 'Chọn từ thời điểm' }),
  ).toHaveFocus();
});

test('disabled and error states retain accessible field wiring', () => {
  view(
    <DateTimePicker
      label="Đến trước thời điểm"
      name="until"
      value=""
      onValueChange={vi.fn()}
      disabled
      error="Cần chọn thời điểm."
    />,
  );
  expect(screen.getByLabelText('Đến trước thời điểm')).toBeDisabled();
  expect(
    screen.getByLabelText('Đến trước thời điểm'),
  ).toHaveAccessibleDescription('Cần chọn thời điểm.');
  expect(
    screen.getByRole('button', { name: 'Chọn đến trước thời điểm' }),
  ).toBeDisabled();
});

test('month and year views browse without committing and allow direct leap-year selection', async () => {
  view(<Example />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
  await user.click(screen.getByRole('button', { name: 'Chọn năm' }));
  await user.click(screen.getByRole('button', { name: '2020' }));
  await user.click(screen.getByRole('button', { name: 'Tháng 2' }));
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2024-02-28T16:45');
  await user.click(screen.getByRole('button', { name: /29 tháng 2.*2020/ }));
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2020-02-29T16:45');
  await user.keyboard('{Shift>}{PageDown}{/Shift}{Enter}');
  expect(screen.getByLabelText('Từ thời điểm')).toHaveValue('2021-02-28T16:45');
});

test('Today preserves time and Now uses the configured timezone across midnight', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-22T18:15:00Z'));

  try {
    view(<Example />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
    await user.click(screen.getByRole('button', { name: 'Hôm nay' }));
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
      '2026-10-23T16:45',
    );
    expect(screen.getByRole('button', { name: /23 tháng 10/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
    await user.click(screen.getByRole('button', { name: 'Bây giờ' }));
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
      '2026-10-23T01:15',
    );
  } finally {
    vi.useRealTimers();
  }
});

test('direct library arrows preserve independent clock fields', async () => {
  view(<Example />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
  act(() => screen.getByRole('listbox', { name: 'Giờ (24 giờ)' }).focus());
  await user.keyboard('{ArrowDown}');
  await waitFor(() =>
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
      '2024-02-28T17:45',
    ),
  );
  await user.keyboard('{ArrowUp}');
  await waitFor(() =>
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
      '2024-02-28T16:45',
    ),
  );
});

test('empty-date wheels expose disabled state and cannot invent a date', async () => {
  const change = vi.fn();
  view(
    <DateTimePicker
      label="Từ thời điểm"
      name="from"
      value=""
      onValueChange={change}
    />,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
  const hours = screen.getByRole('listbox', { name: 'Giờ (24 giờ)' });
  expect(hours).toHaveAttribute('aria-disabled', 'true');
  act(() => hours.focus());
  await user.keyboard('{ArrowDown}');
  expect(change).not.toHaveBeenCalled();
});
