import { act } from '@testing-library/react';
import { useState } from 'react';

import {
  dayText,
  screen,
  typeDay,
  userEvent,
  view,
  waitFor,
} from '@/testing/test-utils';

import { DatePicker, DateTimePicker } from './date-time-picker';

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

const Example = ({ initialValue = '2024-02-28T16:45' }) => {
  const [value, setValue] = useState(initialValue);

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

test.each([
  ['{ArrowLeft}', '2024-02-27T16:45'],
  ['{ArrowUp}', '2024-02-21T16:45'],
  ['{ArrowDown}', '2024-03-06T16:45'],
  ['{Home}', '2024-02-26T16:45'],
  ['{End}', '2024-03-03T16:45'],
  ['{PageUp}', '2024-01-28T16:45'],
  ['{PageDown}', '2024-03-28T16:45'],
  ['{Shift>}{PageUp}{/Shift}', '2023-02-28T16:45'],
])(
  'calendar %s moves focus before committing and preserves time',
  async (keys, expected) => {
    view(<Example />);
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Chọn từ thời điểm' });
    await user.click(trigger);
    await user.keyboard(keys);
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(
      '2024-02-28T16:45',
    );
    const [year, month, day] = expected.slice(0, 10).split('-').map(Number);
    expect(
      screen.getByRole('button', {
        name: new RegExp(`, ${day} tháng ${month}, ${year}$`),
      }),
    ).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(expected);
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  },
);

test.each([
  ['0001-01-01T16:45', '{ArrowLeft}'],
  ['9999-12-31T16:45', '{ArrowRight}'],
])(
  'calendar keyboard navigation stays within its year bounds at %s',
  async (initialValue, keys) => {
    view(<Example initialValue={initialValue} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Chọn từ thời điểm' }));
    const [year, month, day] = initialValue.slice(0, 10).split('-').map(Number);
    const focused = screen.getByRole('button', {
      name: new RegExp(`, ${day} tháng ${month}, ${year}$`),
    });
    await user.keyboard(keys);
    expect(focused).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Từ thời điểm')).toHaveValue(initialValue);
  },
);

const DateExample = ({ initialValue = '2026-11-14', max = '2026-11-16' }) => {
  const [value, setValue] = useState(initialValue);

  return (
    <DatePicker
      label="Ngày sinh"
      name="dateOfBirth"
      value={value}
      max={max}
      onValueChange={setValue}
    />
  );
};

test('date-only mode picks a day without a time, closes, and disables days after max', async () => {
  view(<DateExample />);
  const user = userEvent.setup();

  await user.click(screen.getByRole('button', { name: 'Chọn ngày sinh' }));
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Bây giờ' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /17 tháng 11/ })).toBeDisabled();

  await user.click(screen.getByRole('button', { name: /15 tháng 11/ }));
  expect(dayText('Ngày sinh')).toBe('15/11/2026');
  await waitFor(() =>
    expect(screen.queryByRole('grid')).not.toBeInTheDocument(),
  );
  await user.click(screen.getByRole('button', { name: 'Chọn ngày sinh' }));
  await user.click(screen.getByRole('button', { name: 'Hôm nay' }));
  await waitFor(() =>
    expect(screen.queryByRole('grid')).not.toBeInTheDocument(),
  );
});

test('date-only mode is typed as ddMMyyyy and moves between segments by itself', async () => {
  view(<DateExample />);
  const user = userEvent.setup();

  await typeDay(user, 'Ngày sinh', '01022020');

  expect(dayText('Ngày sinh')).toBe('01/02/2020');
});
