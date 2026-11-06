import { within } from '@testing-library/react';
import { useState } from 'react';

import { screen, userEvent, view } from '@/testing/test-utils';

import { FormDialog } from '../dialog';

import { SearchableSelect } from './searchable-select';

const options = [
  { value: 'p', label: 'Khu trọ', keywords: ['Property'] },
  { value: 'b', label: 'Tòa nhà', keywords: ['Building'] },
  { value: 'x', label: 'Tạm khóa', disabled: true },
];

test('Escape closes a nested picker before its containing form dialog', async () => {
  const close = vi.fn();
  view(
    <FormDialog title="Editor" close={close}>
      <SearchableSelect
        mode="single"
        label="Vị trí"
        options={options}
        value={null}
        onValueChange={vi.fn()}
      />
    </FormDialog>,
  );
  const user = userEvent.setup();
  const trigger = screen.getByRole('combobox', { name: 'Vị trí' });
  await user.click(trigger);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(close).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(close).toHaveBeenCalledOnce();
});

test('searches labels and keywords, selects by keyboard, and restores trigger focus', async () => {
  const changed = vi.fn();
  view(
    <SearchableSelect
      mode="single"
      label="Tài nguyên"
      options={options}
      value={null}
      onValueChange={changed}
    />,
  );
  const user = userEvent.setup();
  const trigger = screen.getByRole('combobox', { name: 'Tài nguyên' });
  await user.click(trigger);
  const search = screen.getByRole('combobox', { name: 'Tìm tài nguyên' });
  expect(search).toHaveFocus();
  await user.type(search, 'toa nha');
  expect(screen.getAllByRole('option')).toHaveLength(1);
  await user.clear(search);
  await user.type(search, 'building');
  await user.keyboard('{Enter}');
  expect(changed).toHaveBeenCalledWith('b');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('multi-select preserves hidden choices, remains open, and skips disabled options', async () => {
  const Example = () => {
    const [value, setValue] = useState<string[]>(['p']);

    return (
      <SearchableSelect
        mode="multiple"
        label="Tài nguyên"
        options={options}
        value={value}
        onValueChange={setValue}
      />
    );
  };

  view(<Example />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('combobox', { name: 'Tài nguyên' }));
  const search = screen.getByRole('combobox', { name: 'Tìm tài nguyên' });
  await user.type(search, 'Building');
  await user.keyboard('{Enter}');
  expect(screen.getByRole('listbox')).toHaveAttribute(
    'aria-multiselectable',
    'true',
  );
  expect(
    screen.getByRole('combobox', { name: 'Tài nguyên' }),
  ).toHaveTextContent('2 mục đã chọn');
  await user.clear(search);
  const list = screen.getByRole('listbox');
  expect(within(list).getByRole('option', { name: 'Khu trọ' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await user.click(within(list).getByRole('option', { name: 'Tạm khóa' }));
  expect(
    screen.getByRole('combobox', { name: 'Tài nguyên' }),
  ).toHaveTextContent('2 mục đã chọn');
  await user.keyboard('{End}{Enter}');
  expect(within(list).getByRole('option', { name: 'Tòa nhà' })).toHaveAttribute(
    'aria-selected',
    'false',
  );
  await user.keyboard('{Escape}');
  expect(screen.getByRole('combobox', { name: 'Tài nguyên' })).toHaveFocus();
});

test('shows distinct loading, empty and retry states without exposing an unresolved ID', async () => {
  const retry = vi.fn();
  const props = {
    mode: 'single' as const,
    label: 'Tài nguyên',
    options: [],
    value: '10000000-0000-4000-8000-000000000001',
    onValueChange: vi.fn(),
  };
  const { rerender } = view(<SearchableSelect {...props} loading />);
  const user = userEvent.setup();
  const trigger = screen.getByRole('combobox', { name: 'Tài nguyên' });
  expect(trigger).toHaveTextContent('Đã chọn');
  await user.click(trigger);
  expect(screen.getByText('Đang tải lựa chọn…')).toBeInTheDocument();
  rerender(<SearchableSelect {...props} />);
  expect(screen.getByText('Không có lựa chọn phù hợp.')).toBeInTheDocument();
  rerender(
    <SearchableSelect {...props} loadError="Không tải được." onRetry={retry} />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Không tải được.');
  await user.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(retry).toHaveBeenCalledOnce();
});

test('connects validation help and disables the trigger', () => {
  view(
    <SearchableSelect
      mode="single"
      label="Tài nguyên"
      options={options}
      value={null}
      onValueChange={() => undefined}
      disabled
      error="Chọn tài nguyên."
    />,
  );
  const trigger = screen.getByRole('combobox', { name: 'Tài nguyên' });
  expect(trigger).toBeDisabled();
  expect(trigger).toHaveAttribute('aria-invalid', 'true');
  expect(trigger).toHaveAccessibleDescription(/Chọn tài nguyên/);
});
