import {
  Bell,
  ChevronDown,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
} from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { RentixLogo } from '@/components/brand/rentix-logo';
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
import { Input } from '@/components/ui/input';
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
import { useTheme } from '@/lib/theme/theme-provider';
import { cn } from '@/utils/cn';

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { actor, signOut } = useSession();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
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
    <div className="min-h-screen bg-background">
      <aside
        aria-label="Điều hướng ứng dụng"
        className={cn(
          'fixed inset-y-0 left-0 z-shell hidden flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-standard ease-standard lg:flex',
          isSidebarCollapsed ? 'w-20' : 'w-64',
        )}
      >
        <div
          className={'flex h-[76px] shrink-0 items-center border-sidebar-border px-4 justify-center'}
        >
          <RentixLogo
            showName={!isSidebarCollapsed}
            markClassName={isSidebarCollapsed ? 'size-10' : 'size-10'}
            className="mx-auto justify-center gap-1"
          />
        </div>
        <SidebarNav collapsed={isSidebarCollapsed} />
      </aside>

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-standard ease-standard lg:pl-64',
          isSidebarCollapsed && 'lg:pl-20',
        )}
      >
        <header className="sticky top-0 z-shell flex h-16 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/90 sm:gap-3 sm:px-6 xl:px-8">
          <MobileNav />
          <Button
            aria-label={
              isSidebarCollapsed
                ? 'Mở rộng thanh điều hướng'
                : 'Thu gọn thanh điều hướng'
            }
            className="hidden lg:-ml-5 lg:mr-5 lg:inline-flex xl:-ml-6 xl:mr-6"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            title={
              isSidebarCollapsed
                ? 'Mở rộng thanh điều hướng'
                : 'Thu gọn thanh điều hướng'
            }
            type="button"
            variant="ghost"
            size="icon"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen aria-hidden="true" className="size-4" />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-4" />
            )}
          </Button>
          <div className="flex shrink-0 items-center font-semibold lg:hidden">
            <RentixLogo markClassName="size-7" />
          </div>
          {env.ENABLE_API_MOCKING && (
            <Badge
              className="shrink-0 text-label"
              title="Mock data / development only"
              variant="warning"
            >
              <span className="sm:hidden">Demo</span>
              <span className="hidden sm:inline">Dữ liệu mô phỏng</span>
            </Badge>
          )}
          <div className="relative hidden min-w-0 max-w-xs flex-1 xl:block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Tìm kiếm (bản demo, chưa khả dụng)"
              className="pl-9"
              disabled
              placeholder="Tìm kiếm (demo)"
              title="Tìm kiếm hiện chưa khả dụng"
              type="search"
            />
          </div>
          <div className="hidden min-w-0 md:block md:w-48 xl:w-56">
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
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-1 sm:flex">
              <Button
                aria-label="Thông báo (bản demo, chưa khả dụng)"
                disabled
                title="Thông báo hiện chưa khả dụng"
                type="button"
                variant="ghost"
                size="icon"
              >
                <Bell aria-hidden="true" className="size-4" />
              </Button>
              <Badge className="text-label" variant="outline">
                Demo
              </Badge>
            </div>
            <Button
              aria-label="Dark theme"
              aria-pressed={theme === 'dark'}
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              type="button"
              variant="ghost"
              size="icon"
            >
              {theme === 'dark' ? (
                <Sun aria-hidden="true" className="size-4" />
              ) : (
                <Moon aria-hidden="true" className="size-4" />
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label={`Tài khoản: ${actor?.displayName ?? 'Tài khoản'}`}
                  className="max-w-48 min-w-0 [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-2 md:max-w-56"
                  variant="ghost"
                >
                  <Avatar aria-hidden="true">
                    <AvatarFallback>{actorInitials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden truncate md:inline">
                    {actor?.displayName ?? 'Tài khoản'}
                  </span>
                  <ChevronDown className="hidden size-4 shrink-0 md:block" />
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
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
};
