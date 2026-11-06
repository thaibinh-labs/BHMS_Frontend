import { act } from '@testing-library/react';
import { useRef, useState } from 'react';

import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import {
  WheelPicker,
  WheelPickerHandle,
  WheelPickerWrapper,
} from './wheel-picker';

beforeEach(() => {
  // jsdom's RAF timestamp and Vitest's global performance clock have different
  // origins. Feed the package one clock, as real browsers do.
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) =>
    window.setTimeout(() => callback(performance.now()), 16),
  );
  vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) =>
    window.clearTimeout(id),
  );
});

afterEach(() => vi.restoreAllMocks());

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Charlie' },
];

function Example({ infinite = false, disabled = false, error = '' }) {
  const [value, setValue] = useState('a');
  const selection = useRef<WheelPickerHandle<string>>(null);

  return (
    <>
      <WheelPickerWrapper>
        <WheelPicker
          label="Choice"
          value={value}
          options={options}
          onValueChange={setValue}
          infinite={infinite}
          disabled={disabled}
          error={error}
          selectionRef={selection}
        />
        <WheelPicker
          label="Other"
          value="c"
          options={options}
          onValueChange={() => undefined}
        />
      </WheelPickerWrapper>
      <button onClick={() => setValue(selection.current!.getValue())}>
        Read selection
      </button>
      <button onClick={() => setValue('a')}>Reset externally</button>
      <output aria-label="Value">{value}</output>
    </>
  );
}

test('external resets reinitialize selection and subsequent animated input still works', async () => {
  view(<Example infinite />);
  const user = userEvent.setup();
  act(() => screen.getByRole('listbox', { name: 'Choice' }).focus());
  await user.keyboard('{ArrowUp}');
  await waitFor(() =>
    expect(screen.getByLabelText('Value')).toHaveTextContent('c'),
  );
  await user.click(screen.getByRole('button', { name: 'Reset externally' }));
  expect(screen.getByRole('listbox', { name: 'Choice' })).toHaveAttribute(
    'data-wheel-value',
    'a',
  );
  act(() => screen.getByRole('listbox', { name: 'Choice' }).focus());
  await user.keyboard('{ArrowUp}');
  await waitFor(() =>
    expect(screen.getByLabelText('Value')).toHaveTextContent('c'),
  );
});

test('numeric option values remain numbers', async () => {
  const change = vi.fn();
  view(
    <WheelPickerWrapper>
      <WheelPicker
        label="Number"
        value={1}
        options={[
          { value: 1, label: 'One' },
          { value: 2, label: 'Two' },
        ]}
        onValueChange={change}
      />
    </WheelPickerWrapper>,
  );
  act(() => screen.getByRole('listbox', { name: 'Number' }).focus());
  await userEvent.setup().keyboard('{ArrowDown}');
  await waitFor(() => expect(change).toHaveBeenCalledWith(2));
});
