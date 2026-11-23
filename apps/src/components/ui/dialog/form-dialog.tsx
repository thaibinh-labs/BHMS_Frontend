import { useId, useRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/utils/cn';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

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
        className={cn('flex flex-col gap-0 overflow-hidden p-0', className)}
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
    className={cn('shrink-0 border-t px-card py-form', className)}
    {...props}
  />
);
