import { useId, useRef, type HTMLAttributes, type ReactNode } from 'react';

import { footerBusy } from '@/components/ui/button/button-actions';
import { cn } from '@/utils/cn';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

/**
 * Dialog widths, chosen by what the dialog holds and never by the screen: a sentence to
 * confirm, a short form, a form with its consequences beside it, or a table to pick from.
 * Narrow screens use the whole width less a margin.
 */
export const dialogSizes = {
  sm: 'max-w-[28rem]',
  md: 'max-w-[40rem]',
  lg: 'max-w-[52rem]',
  xl: 'max-w-[64rem]',
} as const;

export type DialogSize = keyof typeof dialogSizes;

/** Feature owners reset drafts on close; a pending write keeps every exit blocked. */
export const FormDialog = ({
  title,
  description,
  open = true,
  busy = false,
  close,
  restoreFocus,
  onEscapeKeyDown,
  role = 'dialog',
  size = 'md',
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  open?: boolean;
  busy?: boolean;
  close: () => void;
  restoreFocus?: () => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  role?: 'dialog' | 'alertdialog';
  size?: DialogSize;
  className?: string;
  children: ReactNode;
}) => {
  const descriptionId = useId();
  const opener = useRef<HTMLElement | null>(null);
  const openerForm = useRef<HTMLFormElement | null>(null);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && close()}>
      <DialogContent
        role={role}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'flex max-h-[calc(100dvh-4rem)] flex-col gap-0 overflow-hidden p-0',
          dialogSizes[size],
          className,
        )}
        closeDisabled={busy}
        onOpenAutoFocus={() => {
          opener.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          openerForm.current = opener.current?.closest('form') ?? null;
        }}
        onPointerDownOutside={(event) => {
          if (busy) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event);
          if (busy) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          const target =
            opener.current?.isConnected &&
            !opener.current.matches(':disabled, [aria-disabled="true"]')
              ? opener.current
              : openerForm.current?.querySelector<HTMLElement>(
                  'button:not([disabled]), input:not([disabled]), a[href]',
                );
          if (!restoreFocus && !target) return;
          event.preventDefault();
          window.requestAnimationFrame(() => {
            if (restoreFocus) restoreFocus();
            else if (target?.isConnected) target.focus();
          });
        }}
      >
        <DialogHeader className="shrink-0 p-card pb-form">
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription id={descriptionId}>
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};

export const FormDialogBody = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // The top padding keeps the focus ring of the first control inside the scroll area.
      'min-h-0 flex-1 space-y-form overflow-y-auto px-card pb-form pt-1',
      className,
    )}
    {...props}
  />
);

export const FormDialogFooter = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <DialogFooter
    className={cn('shrink-0 border-t px-card py-form', footerBusy, className)}
    {...props}
  />
);

/** The inputs on the left and what they cause on the right, one column on a narrow dialog. */
export const FormDialogColumns = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'grid gap-form lg:grid-cols-2 lg:items-start lg:gap-x-card',
      className,
    )}
    {...props}
  />
);

/**
 * The muted panel beside a dialog's inputs: what they cause, an estimate or a running total.
 * A title names it for screen readers; `status` sits beside the title.
 */
export const DialogAside = ({
  title,
  label,
  description,
  status,
  className,
  children,
}: {
  title?: ReactNode;
  /** The accessible name when the panel shows no title. */
  label?: string;
  description?: ReactNode;
  status?: ReactNode;
  className?: string;
  children?: ReactNode;
}) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      className={cn(
        'min-w-0 space-y-toolbar rounded-card border bg-muted/40 p-toolbar text-body',
        className,
      )}
    >
      {(title || status) && (
        <div className="flex items-start justify-between gap-form">
          <div>
            {title && (
              <h3 id={titleId} className="text-body font-medium">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-metadata text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {status}
        </div>
      )}
      {children}
    </section>
  );
};
