import '@ncdai/react-wheel-picker/style.css';
import * as Primitive from '@ncdai/react-wheel-picker';
import * as React from 'react';
import { createPortal } from 'react-dom';

import { FieldError } from '@/components/ui/form/field-error';
import { cn } from '@/utils/cn';

export type WheelPickerValue = Primitive.WheelPickerValue;
export type WheelPickerOption<T extends WheelPickerValue = string> =
  Primitive.WheelPickerOption<T>;
export type WheelPickerHandle<T extends WheelPickerValue = string> = {
  getValue: () => T;
};
export type WheelPickerProps<T extends WheelPickerValue = string> = Omit<
  Primitive.WheelPickerProps<T>,
  'value' | 'defaultValue' | 'options' | 'onValueChange'
> & {
  label: string;
  ariaLabel?: string;
  value: T;
  options: readonly WheelPickerOption<T>[];
  onValueChange: (value: T) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  selectionRef?: React.Ref<WheelPickerHandle<T>>;
  resetKey?: string;
};

export function WheelPickerWrapper({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.WheelPickerWrapper>) {
  return (
    <Primitive.WheelPickerWrapper
      className={cn(
        'gap-2 rounded-control border border-input bg-popover p-1',
        className,
      )}
      {...props}
    />
  );
}

/** Styling and form integration only. All input and geometry belong to ncdai. */
export function WheelPicker<T extends WheelPickerValue>({
  label,
  ariaLabel,
  value,
  options,
  onValueChange,
  disabled = false,
  error,
  className,
  selectionRef,
  resetKey = '',
  infinite = false,
  visibleCount = 20,
  optionItemHeight = 30,
  scrollSensitivity = 3,
  dragSensitivity = 3,
  classNames,
}: WheelPickerProps<T>) {
  const id = React.useId();
  const host = React.useRef<HTMLDivElement>(null);
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  const [reduced, setReduced] = React.useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const latest = React.useRef(value);
  const emitted = React.useRef(value);
  const [epoch, setEpoch] = React.useState(0);
  const previous = React.useRef(value);

  latest.current = value;

  const source = React.useMemo(() => [...options], [options]);

  // 1.2.3's memoized controlled setter can retain its initial value. Internal
  // state avoids that defect; only genuine external changes reinitialize it.
  React.useLayoutEffect(() => {
    if (previous.current !== value && emitted.current !== value)
      setEpoch((current) => current + 1);
    previous.current = value;
  }, [value]);

  React.useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    const update = () => setReduced(media?.matches ?? false);

    media?.addEventListener('change', update);

    return () => media?.removeEventListener('change', update);
  }, []);

  const generation = `${epoch}:${resetKey}:${reduced}`;

  const active = React.useRef(generation);

  active.current = generation;

  React.useEffect(() => {
    active.current = generation;

    return () => {
      active.current = '';
    };
  }, [generation]);

  React.useLayoutEffect(() => {
    const element =
      host.current?.querySelector<HTMLElement>('[data-rwp]') ?? null;
    setRoot((current) => (current === element ? current : element));
    if (!element) return;
    element.setAttribute('role', 'listbox');
    if (disabled) element.tabIndex = -1;
    element.setAttribute('aria-label', ariaLabel ?? label);
    element.setAttribute('aria-disabled', String(disabled));
    element.setAttribute('aria-invalid', String(Boolean(error)));
    element.setAttribute('data-wheel-value', String(value));
    const index = options.findIndex((option) => option.value === value);
    if (index >= 0)
      element.setAttribute('aria-activedescendant', `${id}-${index}`);
    if (error) element.setAttribute('aria-describedby', `${id}-error`);
    else element.removeAttribute('aria-describedby');
    element
      .querySelector('[data-rwp-options]')
      ?.setAttribute('aria-hidden', 'true');
    element
      .querySelector('[data-rwp-highlight-wrapper]')
      ?.setAttribute('aria-hidden', 'true');
  }, [generation, value, options, ariaLabel, label, disabled, error, id]);

  React.useImperativeHandle(selectionRef, () => ({
    getValue: () => {
      const transform = host.current?.querySelector<HTMLElement>(
        '[data-rwp-highlight-list]',
      )?.style.transform;
      const offset = transform?.match(/translateY\((-?[\d.]+)px\)/)?.[1];
      if (offset === undefined || !options.length) return latest.current;
      const index = Math.round(-Number(offset) / optionItemHeight);
      const normalized = infinite
        ? ((index % options.length) + options.length) % options.length
        : Math.max(0, Math.min(options.length - 1, index));

      return options[normalized]?.disabled
        ? latest.current
        : options[normalized]?.value ?? latest.current;
    },
  }));

  return (
    <div
      ref={host}
      // Preserve the official group's perspective through this label container.
      style={{ transformStyle: 'preserve-3d' }}
      {...(disabled ? { inert: '' } : {})}
      aria-disabled={disabled}
      className={cn(
        'min-w-0 flex-1',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      <p className="mb-2 text-center text-metadata font-medium text-muted-foreground">
        {label}
      </p>
      <Primitive.WheelPicker
        key={generation}
        defaultValue={value}
        options={source}
        infinite={infinite}
        visibleCount={visibleCount}
        optionItemHeight={optionItemHeight}
        scrollSensitivity={reduced ? 100 : scrollSensitivity}
        dragSensitivity={reduced ? 30 : dragSensitivity}
        onValueChange={(next) => {
          if (active.current !== generation || disabled) return;
          emitted.current = next;
          onValueChange(next);
        }}
        classNames={{
          optionItem: cn('text-muted-foreground', classNames?.optionItem),
          highlightWrapper: cn(
            'rounded-control bg-secondary text-primary data-[rwp-focused]:ring-2 data-[rwp-focused]:ring-inset data-[rwp-focused]:ring-ring',
            classNames?.highlightWrapper,
          ),
          highlightItem: cn(
            'font-semibold tabular-nums',
            classNames?.highlightItem,
          ),
        }}
      />
      {root &&
        createPortal(
          <ul role="presentation" className="sr-only">
            {options.map((option, index) => (
              <li
                key={index}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={disabled || option.disabled}
              >
                {option.label}
              </li>
            ))}
          </ul>,
          root,
        )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
