import { Building2, ChevronDown, LogOut } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { MobileNav } from '@/components/layouts/mobile-nav';
import { SidebarNav } from '@/components/layouts/sidebar-nav';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { env } from '@/config/env';
import { paths } from '@/config/paths';
import { useSession } from '@/lib/session/session-provider';

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { actor, signOut } = useSession();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const actorInitials = (actor?.displayName ?? 'Tài khoản')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('vi-VN');

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      navigate(paths.auth.login.getHref(), { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-shell border-b bg-background">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <MobileNav />
          <div className="flex items-center gap-2 font-semibold">
            <Building2 className="size-5 text-brand" aria-hidden="true" />
            <span>BHMS</span>
          </div>
          {env.ENABLE_API_MOCKING && (
            <Badge
              className="text-label"
              title="Mock data / development only"
              variant="warning"
            >
              Dữ liệu mô phỏng
            </Badge>
          )}
          <div className="hidden min-w-0 flex-1 md:block">
            <div className="mx-auto w-full max-w-xs">
              <Select disabled>
                <SelectTrigger aria-label="Phạm vi khu trọ">
                  <SelectValue placeholder="Phạm vi khu trọ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="future">
                    Chọn khu trọ khi có dữ liệu
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="ml-auto max-w-64 [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-2"
                variant="ghost"
              >
                <Avatar aria-hidden="true">
                  <AvatarFallback>{actorInitials}</AvatarFallback>
                </Avatar>
                <span className="truncate">
                  {actor?.displayName ?? 'Tài khoản'}
                </span>
                <ChevronDown className="size-4 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                {actor?.roles.join(', ') || 'Chưa đăng nhập'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isSigningOut}
                onSelect={() => void handleSignOut()}
              >
                <LogOut className="mr-2 size-4" />
                {isSigningOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="grid min-h-[calc(100vh-3.5rem)] md:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden border-r bg-background p-4 md:block">
          <SidebarNav />
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
};
