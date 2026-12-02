import { Save } from 'lucide-react';
import { useId, useLayoutEffect, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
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
    label: string;
    name: string;
    value: string;
  };
};

export const FormActionBar = ({
  form,
  submitLabel: providedSubmitLabel,
  submitIcon = <Save aria-hidden="true" className="size-4" />,
  cancelLabel: providedCancelLabel,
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
  const cancelLabel = providedCancelLabel ?? t('common:cancel');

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
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-toolbar max-sm:[&>button]:flex-1">
        {leading && <div className="min-w-0 flex-auto">{leading}</div>}
        {onCancel && (
          <Button
            type="button"
            size="lg"
            variant="outline"
            icon={buttonIcons.cancel}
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
          size="lg"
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
            variant="secondary"
            size="lg"
            name={secondarySubmit.name}
            value={secondarySubmit.value}
            disabled={pending || Boolean(reason)}
            aria-describedby={reason ? id : undefined}
          >
            {secondarySubmit.label}
          </Button>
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
