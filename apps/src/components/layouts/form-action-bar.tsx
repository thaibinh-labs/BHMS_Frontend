import { useId, useLayoutEffect, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { actionIcon, footerBusy } from '@/components/ui/button/button-actions';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { ActionReason } from './action-reason';
import { useElementSize } from './use-element-size';

const stickyBars = new Map<HTMLElement, number>();

const updateScrollInset = () => {
  document.documentElement.style.setProperty(
    '--sticky-form-height',
    `${Math.max(0, ...stickyBars.values())}px`,
  );
};

export type FormActionBarProps = {
  form?: string;
  submitLabel?: string;
  submitIcon?: ReactNode;
  cancelLabel?: string;
  onCancel?: () => void;
  pending?: boolean;
  unchanged?: boolean;
  disabledReason?: string;
  placement?: 'inline' | 'sticky';
  leading?: ReactNode;
  secondarySubmit?: {
    name: string;
    value: string;
  };
};

export const FormActionBar = ({
  form,
  submitLabel: providedSubmitLabel,
  submitIcon = actionIcon('save'),
  cancelLabel,
  onCancel,
  pending = false,
  unchanged = false,
  disabledReason,
  placement = 'sticky',
  leading,
  secondarySubmit,
}: FormActionBarProps) => {
  const t = useTranslate();

  const submitLabel = providedSubmitLabel ?? t('common:saveChanges');

  const id = useId();

  const { ref, height } = useElementSize<HTMLDivElement>();

  const reason =
    disabledReason ??
    (!pending && unchanged ? t('common:noChanges') : undefined);

  useLayoutEffect(() => {
    const element = ref.current;
    if (placement !== 'sticky' || !element) return;
    stickyBars.set(element, height);
    updateScrollInset();

    return () => {
      stickyBars.delete(element);
      updateScrollInset();
    };
  }, [placement, ref, height]);

  return (
    <div
      ref={ref}
      data-form-actions={placement}
      role="group"
      aria-label={t('common:formActions')}
      className={cn(
        'min-w-0 border-t bg-background py-4',
        placement === 'sticky' && 'form-actions-sticky',
      )}
    >
      <div
        className={cn(
          'flex min-w-0 flex-wrap items-center justify-end gap-toolbar max-sm:[&>button]:flex-1',
          footerBusy,
        )}
      >
        {leading && <div className="min-w-0 flex-auto">{leading}</div>}
        {onCancel && (
          <Button
            type="button"
            // Inline bars sit in dialogs, where Đóng dismisses and Hủy names a business cancel.
            action={placement === 'inline' ? 'close' : 'cancel'}
            disabled={pending}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
        )}
        <Button
          type="submit"
          aria-label={submitLabel}
          form={form}
          disabled={pending || Boolean(reason)}
          isLoading={pending}
          icon={submitIcon}
          aria-describedby={reason ? id : undefined}
        >
          {submitLabel}
        </Button>
        {secondarySubmit && (
          <Button
            type="submit"
            form={form}
            action="saveAndCreateAnother"
            isLoading={pending}
            name={secondarySubmit.name}
            value={secondarySubmit.value}
            disabled={pending || Boolean(reason)}
            aria-describedby={reason ? id : undefined}
          />
        )}
      </div>
      {reason && (
        <ActionReason id={id} className="text-right">
          {reason}
        </ActionReason>
      )}
    </div>
  );
};
