import { Plus } from 'lucide-react';
import * as React from 'react';

import type { PageAction } from '@/components/layouts';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export const hierarchyCreateAction = (
  id: string,
  label: string,
  onSelect: () => void,
): PageAction => ({
  id,
  label,
  shortLabel: 'Tạo',
  kind: 'command',
  priority: 'primary',
  icon: <Plus aria-hidden="true" />,
  onSelect,
});

export const restoreHierarchyFocus = (opener: React.RefObject<HTMLElement>) => {
  const target = opener.current?.isConnected
    ? opener.current
    : document.querySelector<HTMLElement>(
        'main button:not([disabled]), main a[href]',
      );
  target?.focus();
};

export const HierarchyFormDialog = ({
  title,
  busy,
  close,
  restoreFocus,
  children,
}: React.PropsWithChildren<{
  title: string;
  busy: boolean;
  close: () => void;
  restoreFocus?: () => void;
}>) => (
  <Dialog open onOpenChange={(open) => !open && !busy && close()}>
    <DialogContent
      aria-describedby={undefined}
      className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0"
      closeDisabled={busy}
      onPointerDownOutside={(event) => {
        if (busy) event.preventDefault();
      }}
      onEscapeKeyDown={(event) => {
        if (busy) event.preventDefault();
      }}
      onCloseAutoFocus={
        restoreFocus
          ? (event) => {
              event.preventDefault();
              restoreFocus();
            }
          : undefined
      }
    >
      <DialogHeader className="shrink-0 px-6 pb-4 pt-6">
        <DialogTitle className="pr-6">{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

export const hierarchyFormClass = (modal: boolean) =>
  modal ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'space-y-4';

export const HierarchyFormBody = ({
  modal,
  children,
}: React.PropsWithChildren<{ modal: boolean }>) => (
  <div
    className={
      modal ? 'min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6' : 'space-y-4'
    }
  >
    {children}
  </div>
);

export const HierarchyFormFooter = ({
  modal,
  children,
}: React.PropsWithChildren<{ modal: boolean }>) => (
  <div className={modal ? 'shrink-0 px-6' : undefined}>{children}</div>
);

/** Recovery refreshes reads only; a committed creation is never sent again. */
export const useHierarchyRecovery = (
  command: {
    recover: () => Promise<void>;
    isRecovering: boolean;
    refreshFailed: boolean;
  },
  close?: () => void,
) => {
  const [attempted, setAttempted] = React.useState(false);
  React.useEffect(() => {
    if (attempted && !command.isRecovering && !command.refreshFailed) close?.();
  }, [attempted, command.isRecovering, command.refreshFailed, close]);
  return async () => {
    await command.recover();
    setAttempted(true);
  };
};
