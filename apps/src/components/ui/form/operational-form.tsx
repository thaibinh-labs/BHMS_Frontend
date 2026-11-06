import * as React from 'react';
import { useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

export const RequiredIndicator = () => (
  <span aria-hidden="true" className="ml-0.5 text-muted-foreground">
    *
  </span>
);

export const FormFieldLabel = ({
  children,
  required = false,
}: {
  children: React.ReactNode;
  required?: boolean;
}) => {
  const t = useTranslate();

  return (
    <span>
      {children}
      {required && (
        <>
          <RequiredIndicator />
          <span className="sr-only">{' ' + t('common:required')}</span>
        </>
      )}
    </span>
  );
};

export const FormActions = ({
  cancelLabel: providedCancelLabel,
  submitLabel: providedSubmitLabel,
  onCancel,
  className,
}: {
  cancelLabel?: string;
  submitLabel?: string;
  onCancel: () => void;
  className?: string;
}) => {
  const t = useTranslate();

  const cancelLabel = providedCancelLabel ?? t('common:cancel');
  const submitLabel = providedSubmitLabel ?? t('common:save');

  const { formState } = useFormContext();

  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end',
        className,
      )}
    >
      <Button
        type="button"
        variant="secondary"
        onClick={onCancel}
        disabled={formState.isSubmitting}
      >
        {cancelLabel}
      </Button>
      <Button
        type="submit"
        disabled={formState.isSubmitting}
        isLoading={formState.isSubmitting}
      >
        {submitLabel}
      </Button>
    </div>
  );
};

export type FormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export const FormSheet = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: FormSheetProps) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-xl">
      <SheetHeader className="border-b p-card">
        <SheetTitle>{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </SheetHeader>
      <div className="flex-1 overflow-y-auto p-card">{children}</div>
      {footer && (
        <SheetFooter className="border-t p-card">{footer}</SheetFooter>
      )}
    </SheetContent>
  </Sheet>
);
