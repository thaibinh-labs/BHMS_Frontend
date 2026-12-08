import * as React from 'react';

import { Input, type InputProps } from './input';

/** `1500000` as `1.500.000`, the way amounts in VND are shown everywhere else. */
export const groupDigits = (digits: string) =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export type MoneyInputProps = Omit<
  InputProps,
  'value' | 'onChange' | 'type'
> & {
  /** Digits only, as the form and the API keep it. */
  value: string;
  onValueChange: (digits: string) => void;
};

/**
 * A whole-number amount shown in groups of three digits. The value stays a plain digit
 * string, so it never passes through `Number`; `maxLength` limits digits, not characters.
 */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  ({ value, onValueChange, maxLength, ...props }, ref) => {
    const input = React.useRef<HTMLInputElement | null>(null);
    const caret = React.useRef<number | null>(null);

    // The text is rewritten on change, which would send the caret to the end.
    React.useLayoutEffect(() => {
      if (caret.current === null) return;
      input.current?.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    });

    return (
      <Input
        autoComplete="off"
        {...props}
        ref={(node) => {
          input.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        inputMode="numeric"
        value={groupDigits(value)}
        onChange={(event) => {
          const text = event.target.value;
          const digits = text.replace(/\D/g, '').slice(0, maxLength);
          const before = text
            .slice(0, event.target.selectionStart ?? text.length)
            .replace(/\D/g, '').length;
          const grouped = groupDigits(digits);
          let position = 0;

          for (let seen = 0; position < grouped.length && seen < before; )
            if (/\d/.test(grouped[position++])) seen += 1;

          caret.current = position;
          onValueChange(digits);
        }}
      />
    );
  },
);

MoneyInput.displayName = 'MoneyInput';
