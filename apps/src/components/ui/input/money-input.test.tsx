import * as React from 'react';

import { render, screen, userEvent } from '@/testing/test-utils';

import { MoneyInput, groupDigits } from './money-input';

const Harness = ({ onDigits }: { onDigits: (digits: string) => void }) => {
  const [value, setValue] = React.useState('');

  return (
    <MoneyInput
      aria-label="Amount"
      maxLength={9}
      value={value}
      onValueChange={(digits) => {
        setValue(digits);
        onDigits(digits);
      }}
    />
  );
};

describe('MoneyInput', () => {
  test('groups digits in threes with a space', () => {
    expect(groupDigits('0')).toBe('0');
    expect(groupDigits('999')).toBe('999');
    expect(groupDigits('1000')).toBe('1.000');
    expect(groupDigits('1500000')).toBe('1.500.000');
  });

  test('shows groups but hands out plain digits, ignoring other characters', async () => {
    const seen: string[] = [];
    const user = userEvent.setup();
    render(<Harness onDigits={(digits) => seen.push(digits)} />);

    const input = screen.getByRole('textbox', { name: 'Amount' });
    await user.type(input, '1a5,0000');

    expect(input).toHaveValue('150.000');
    expect(seen.at(-1)).toBe('150000');
  });

  test('keeps the caret in place when a digit is inserted in the middle', async () => {
    const user = userEvent.setup();
    render(<Harness onDigits={() => undefined} />);

    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Amount',
    });
    await user.type(input, '1000');
    input.setSelectionRange(1, 1);
    await user.keyboard('2');

    expect(input).toHaveValue('12.000');
    expect(input.selectionStart).toBe(2);
  });

  test('maxLength counts digits, not the spaces between them', async () => {
    const user = userEvent.setup();
    render(<Harness onDigits={() => undefined} />);

    const input = screen.getByRole('textbox', { name: 'Amount' });
    await user.type(input, '12345678901');

    expect(input).toHaveValue('123.456.789');
  });
});
