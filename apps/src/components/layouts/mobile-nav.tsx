import { Menu } from 'lucide-react';
import * as React from 'react';
import { useLocation } from 'react-router';

import { RentixLogo } from '@/components/brand/rentix-logo';
import { SidebarNav } from '@/components/layouts/sidebar-nav';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export const MobileNav = () => {
  const [open, setOpen] = React.useState(false);
  const location = useLocation();
  React.useEffect(() => setOpen(false), [location.pathname]);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          aria-label="Mở điều hướng"
          className="lg:hidden"
          size="icon"
          variant="ghost"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 max-w-[85vw] bg-sidebar p-0 text-sidebar-foreground"
      >
        <SheetHeader className="border-b border-sidebar-border p-4">
          <SheetTitle>
            <RentixLogo markClassName="size-7" />
          </SheetTitle>
        </SheetHeader>
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto">
          <SidebarNav />
        </div>
      </SheetContent>
    </Sheet>
  );
};
