import * as React from 'react';

import { buttonIcons } from '@/components/ui/button/button-icons';
import { useDisclosure } from '@/hooks/use-disclosure';
import { useTranslate } from '@/lib/i18n/instance';

import { Button } from '../button';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../sheet';

type FormDrawerProps = {
  isDone: boolean;
  triggerButton: React.ReactElement;
  submitButton: React.ReactElement;
  title: string;
  children: React.ReactNode;
};

export const FormDrawer = ({
  title,
  children,
  isDone,
  triggerButton,
  submitButton,
}: FormDrawerProps) => {
  const t = useTranslate();
  const { close, open, isOpen } = useDisclosure();

  React.useEffect(() => {
    if (isDone) close();
  }, [isDone, close]);

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(nextOpen) => (nextOpen ? open() : close())}
    >
      <SheetTrigger asChild>{triggerButton}</SheetTrigger>
      <SheetContent className="flex max-w-[800px] flex-col justify-between sm:max-w-[540px]">
        <div className="flex flex-col">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div>{children}</div>
        </div>
        <SheetFooter>
          <Button
            icon={buttonIcons.cancel}
            variant="secondary"
            type="button"
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          {submitButton}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
