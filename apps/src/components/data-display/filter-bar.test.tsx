import { screen, userEvent, view } from '@/testing/test-utils';

import { FilterBar } from './filter-bar';
import { FilterField } from './filter-field';
import { FilterRange } from './filter-range';

const Harness = ({
  advancedCount = 0,
  filtered = false,
  onSubmit = () => undefined,
  onClear = () => undefined,
  withAdvanced = true,
}: {
  advancedCount?: number;
  filtered?: boolean;
  onSubmit?: () => void;
  onClear?: () => void;
  withAdvanced?: boolean;
}) => (
  <FilterBar
    label="Tìm hóa đơn"
    filtered={filtered}
    onSubmit={onSubmit}
    onClear={onClear}
    advancedCount={advancedCount}
    advanced={
      withAdvanced ? (
        <FilterRange label="Hạn thanh toán">
          <FilterField label="Hạn từ ngày">
            <input />
          </FilterField>
          <FilterField label="Hạn đến ngày">
            <input />
          </FilterField>
        </FilterRange>
      ) : undefined
    }
  >
    <FilterField label="Phòng">
      <input />
    </FilterField>
    <FilterField label="Người nhận">
      <input />
    </FilterField>
  </FilterBar>
);

test('keeps the secondary fields collapsed until the toggle is pressed', async () => {
  const user = userEvent.setup();
  view(<Harness />);

  expect(screen.getByRole('search', { name: 'Tìm hóa đơn' })).toBeVisible();
  expect(
    screen.queryByRole('group', { name: 'Hạn thanh toán' }),
  ).not.toBeInTheDocument();

  const toggle = screen.getByRole('button', { name: /Bộ lọc nâng cao/ });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await user.click(toggle);

  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('group', { name: 'Hạn thanh toán' })).toBeVisible();
  expect(screen.getByLabelText('Hạn từ ngày')).toBeVisible();
});

test('opens the section and counts the secondary filters that are set', () => {
  view(<Harness advancedCount={2} />);

  expect(screen.getByRole('group', { name: 'Hạn thanh toán' })).toBeVisible();
  expect(screen.getByLabelText('2 bộ lọc nâng cao đã chọn')).toBeVisible();
});

test('opens the section when a secondary value arrives after the first render', () => {
  const { rerender } = view(<Harness />);
  expect(
    screen.queryByRole('group', { name: 'Hạn thanh toán' }),
  ).not.toBeInTheDocument();

  rerender(<Harness advancedCount={1} />);
  expect(screen.getByRole('group', { name: 'Hạn thanh toán' })).toBeVisible();
});

test('submits on Enter and shows the clear button only while filtered', async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  const onClear = vi.fn();
  const { rerender } = view(<Harness onSubmit={onSubmit} onClear={onClear} />);

  expect(
    screen.queryByRole('button', { name: 'Xóa bộ lọc' }),
  ).not.toBeInTheDocument();
  await user.type(screen.getByLabelText('Phòng'), 'P101{Enter}');
  expect(onSubmit).toHaveBeenCalledTimes(1);

  rerender(<Harness filtered onSubmit={onSubmit} onClear={onClear} />);
  await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
  expect(onClear).toHaveBeenCalledTimes(1);
});

test('has no toggle on a wide form with a single field and no secondary fields', () => {
  view(
    <FilterBar label="Tìm" onSubmit={() => undefined} onClear={() => undefined}>
      <FilterField label="Mã">
        <input />
      </FilterField>
    </FilterBar>,
  );

  expect(
    screen.queryByRole('button', { name: /Bộ lọc/ }),
  ).not.toBeInTheDocument();
});

test('shows a form error as an alert', () => {
  view(
    <FilterBar
      label="Tìm"
      error="Số điện thoại không hợp lệ"
      onSubmit={() => undefined}
      onClear={() => undefined}
    >
      <FilterField label="Mã">
        <input />
      </FilterField>
    </FilterBar>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Số điện thoại không hợp lệ',
  );
});

test('treats the fields of a Fragment as separate fields', () => {
  view(
    <FilterBar
      label="Tìm hóa đơn"
      onSubmit={() => undefined}
      onClear={() => undefined}
    >
      <>
        <FilterField label="Phòng">
          <input />
        </FilterField>
        <FilterField label="Người nhận">
          <input />
        </FilterField>
      </>
    </FilterBar>,
  );

  const hidden = (label: string) =>
    screen.getByLabelText(label).closest('[class~="max-sm:hidden"]');

  expect(hidden('Phòng')).toBeNull();
  expect(hidden('Người nhận')).not.toBeNull();
});
