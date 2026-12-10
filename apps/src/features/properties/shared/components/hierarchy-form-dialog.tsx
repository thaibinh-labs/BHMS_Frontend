import { Plus } from 'lucide-react';
import * as React from 'react';

import type { PageAction } from '@/components/layouts';
import {
  FormDialog,
  FormDialogBody,
  type DialogSize,
} from '@/components/ui/dialog';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

export const hierarchyCreateAction = (
  id: string,
  label: string,
  onSelect: () => void,
  t: Translate = translate,
): PageAction => ({
  id,
  label,
  shortLabel: t('common:create'),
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
  size = 'lg',
  onEscapeKeyDown,
  children,
}: React.PropsWithChildren<{
  title: string;
  busy: boolean;
  close: () => void;
  restoreFocus?: () => void;
  size?: DialogSize;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}>) => (
  <FormDialog
    title={title}
    busy={busy}
    close={close}
    restoreFocus={restoreFocus}
    onEscapeKeyDown={onEscapeKeyDown}
    size={size}
  >
    {children}
  </FormDialog>
);

export const hierarchyFormClass = (modal: boolean) =>
  modal ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'space-y-form';

export const HierarchyFormBody = ({
  modal,
  children,
}: React.PropsWithChildren<{
  modal: boolean;
}>) =>
  modal ? (
    <FormDialogBody>{children}</FormDialogBody>
  ) : (
    <div className="space-y-form">{children}</div>
  );

export const HierarchyFormFooter = ({
  modal,
  children,
}: React.PropsWithChildren<{
  modal: boolean;
}>) => <div className={modal ? 'shrink-0 px-card' : undefined}>{children}</div>;
