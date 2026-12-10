import { CircleAlert, Info } from 'lucide-react';
import * as React from 'react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { useDisclosure } from '@/hooks/use-disclosure';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../dialog';
import { dialogSizes } from '../form-dialog';

import { confirmationFooterClassName } from './confirmation-fields';

export type ConfirmationDialogProps = {
  triggerButton: React.ReactElement;
  confirmButton: React.ReactElement;
  title: string;
  body?: string;
  cancelButtonText?: string;
  icon?: 'danger' | 'info';
  isDone?: boolean;
};

export const ConfirmationDialog = ({
  triggerButton,
  confirmButton,
  title,
  body = '',
  cancelButtonText,
  icon = 'danger',
  isDone = false,
}: ConfirmationDialogProps) => {
  const t = useTranslate();
  const { close, open, isOpen } = useDisclosure();

  const cancelButtonRef = React.useRef(null);
  const descriptionId = React.useId();

  useEffect(() => {
    if (isDone) {
      close();
    }
  }, [isDone, close]);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          close();
        } else {
          open();
        }
      }}
    >
      <DialogTrigger asChild>{triggerButton}</DialogTrigger>
      <DialogContent
        className={cn(
          'grid-cols-1 gap-form [overflow-wrap:anywhere]',
          dialogSizes.sm,
        )}
        aria-describedby={body ? descriptionId : undefined}
      >
        <DialogHeader className="min-w-0">
          <DialogTitle className="flex items-center gap-2">
            {icon === 'danger' && (
              <CircleAlert
                className="size-6 shrink-0 text-destructive-text"
                aria-hidden="true"
              />
            )}
            {icon === 'info' && (
              <Info
                className="size-6 shrink-0 text-information"
                aria-hidden="true"
              />
            )}
            <span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>
          </DialogTitle>
        </DialogHeader>

        {body && (
          <DialogDescription
            id={descriptionId}
            className="[overflow-wrap:anywhere]"
          >
            {body}
          </DialogDescription>
        )}

        <DialogFooter className={confirmationFooterClassName}>
          <Button
            icon={buttonIcons.cancel}
            type="button"
            ref={cancelButtonRef}
            variant="secondary"
            onClick={close}
          >
            {cancelButtonText ?? t('common:close')}
          </Button>
          {confirmButton}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
