import { Menu } from 'lucide-react';
import * as React from 'react';
import { useLocation } from 'react-router';

import { SidebarBrand } from '@/app/shell/sidebar-brand';
import { SidebarNav } from '@/app/shell/sidebar-nav';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useTranslate } from '@/lib/i18n/instance';

export const MobileNav = () => {
  const t = useTranslate();

  const [open, setOpen] = React.useState(false);

  const location = useLocation();

  React.useEffect(() => setOpen(false), [location.pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          aria-label={t('app:openNavigation')}
          className="lg:hidden"
          size="icon"
          variant="tertiary"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 max-w-[85vw] bg-sidebar p-0 text-sidebar-foreground"
      >
        <SheetHeader className="border-b border-sidebar-border/20 p-4">
          <SheetTitle className="sr-only">
            {t('app:applicationNavigation')}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {t('app:selectAModuleToContinue')}
          </SheetDescription>
          <SidebarBrand compact />
        </SheetHeader>
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto">
          <SidebarNav />
        </div>
      </SheetContent>
    </Sheet>
  );
};
