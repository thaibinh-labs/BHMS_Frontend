import { Menu } from 'lucide-react';
import * as React from 'react';
import { useLocation } from 'react-router';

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
          className="md:hidden"
          size="icon"
          variant="ghost"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="border-b p-4">
          <SheetTitle>BHMS</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <SidebarNav />
        </div>
      </SheetContent>
    </Sheet>
  );
};
