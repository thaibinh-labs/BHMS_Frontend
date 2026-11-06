import * as React from 'react';

import {
  WheelPicker,
  type WheelPickerHandle,
} from '@/components/ui/wheel-picker';

export type TimeWheelHandle = WheelPickerHandle<string>;

/** Independent cyclic clock columns; interaction/styling lives in shared UI. */
export const TimeWheel = React.forwardRef<
  TimeWheelHandle,
  {
    label: string;
    value: string;
    count: number;
    disabled: boolean;
    change: (value: string) => void;
    refreshKey: string;
  }
>(({ label, value, count, disabled, change, refreshKey }, ref) => {
  const options = React.useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const text = String(index).padStart(2, '0');

        return { value: text, label: text };
      }),
    [count],
  );

  return (
    <WheelPicker
      label={label === 'Phút' ? 'Phút' : 'Giờ'}
      ariaLabel={label}
      value={value}
      options={options}
      disabled={disabled}
      onValueChange={change}
      selectionRef={ref}
      resetKey={refreshKey}
      infinite
    />
  );
});
TimeWheel.displayName = 'TimeWheel';
