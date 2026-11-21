import {
  Bell,
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { MobileNav } from '@/app/shell/mobile-nav';
import { SidebarBrand } from '@/app/shell/sidebar-brand';
import { SidebarNav } from '@/app/shell/sidebar-nav';
import { LanguageSelector } from '@/components/language-selector';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notifications';
import { paths } from '@/config/paths';
import { selectLanguage, useTranslate } from '@/lib/i18n/instance';
import { normalizeLanguage } from '@/lib/i18n/language';
import { useSession } from '@/lib/session/session-provider';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';
import { cn } from '@/utils/cn';

export const AppShell = ({
  children,
  propertySwitcher,
  onChangePassword,
  accountTriggerRef,
}: {
  children: React.ReactNode;
  propertySwitcher?: React.ReactNode;
  onChangePassword?: () => void;
  accountTriggerRef?: React.Ref<HTMLButtonElement>;
}) => {
  const t = useTranslate();
  const { i18n } = useTranslation();
  const language = normalizeLanguage(i18n.resolvedLanguage) ?? 'vi';
  const { actor, signOut } = useSession();
  const guard = useOptionalUnsavedChanges();
  const navigate = useNavigate();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const actorInitials = (actor?.displayName ?? t('common:account'))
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
    } catch {
      notify({
        type: 'warning',
        title: t('app:signedOutOnThisDevice'),
        resource: 'auth:logout',
        message: t('app:couldNotConfirmSignOutWithTheServerSignIn'),
      });
      navigate(paths.auth.login.getHref(), { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <a
        className="sr-only fixed left-4 top-4 z-[60] rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-lg focus:not-sr-only focus:outline-none focus:ring-2 focus:ring-ring"
        href="#main-content"
      >
        {t('app:skipToMainContent')}
      </a>
      <aside
        aria-label={t('app:applicationNavigation')}
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-sidebar-border/20 bg-sidebar text-sidebar-foreground transition-[width] duration-standard ease-standard will-change-[width] lg:flex',
          isSidebarCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
        )}
      >
        <div className="flex h-header shrink-0 items-center border-b border-sidebar-border/20 px-3">
          <SidebarBrand collapsed={isSidebarCollapsed} className="w-full" />
        </div>
        <SidebarNav collapsed={isSidebarCollapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <header className="sticky top-0 z-shell flex h-header shrink-0 items-center gap-2 border-b border-border bg-background px-content sm:gap-3 lg:pl-2">
          <MobileNav />
          <Button
            aria-label={
              isSidebarCollapsed
                ? t('app:expandNavigation')
                : t('app:collapseNavigation')
            }
            className="hidden shrink-0 lg:-ml-2 lg:inline-flex"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            title={
              isSidebarCollapsed
                ? t('app:expandNavigation')
                : t('app:collapseNavigation')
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
            <SidebarBrand compact />
          </div>
          <div className="relative hidden min-w-0 max-w-xs flex-1 xl:block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label={t('app:searchDemoUnavailable')}
              className="pl-9"
              disabled
              placeholder={t('app:searchDemo')}
              title={t('app:searchIsCurrentlyUnavailable')}
              type="search"
            />
          </div>
          {propertySwitcher ?? (
            <Button
              disabled
              variant="outline"
              aria-label={t('app:propertyScope')}
              className="min-w-0 flex-1 [&>span]:truncate"
            >
              <span className="truncate">{t('app:propertyScope')}</span>
            </Button>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <LanguageSelector compact className="hidden sm:inline-flex" />
            <div className="hidden items-center gap-1 sm:flex">
              <Button
                aria-label={t('app:notificationsDemoUnavailable')}
                disabled
                title={t('app:notificationsAreCurrentlyUnavailable')}
                type="button"
                variant="ghost"
                size="icon"
              >
                <Bell aria-hidden="true" className="size-4" />
              </Button>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={accountTriggerRef}
                  className="min-w-0 max-w-48 md:max-w-56 [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-2"
                  variant="ghost"
                >
                  {/* Name from content, not aria-label, so the visible name stays part of it (WCAG 2.5.3). */}
                  <span className="sr-only">
                    {t('app:accountValue', {
                      v0: actor?.displayName ?? t('common:account'),
                    })}
                  </span>
                  <Avatar aria-hidden="true">
                    <AvatarFallback>{actorInitials}</AvatarFallback>
                  </Avatar>
                  <span
                    aria-hidden="true"
                    className="hidden truncate md:inline"
                  >
                    {actor?.displayName ?? t('common:account')}
                  </span>
                  <ChevronDown className="hidden size-4 shrink-0 md:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-2 sm:w-72">
                <DropdownMenuLabel className="p-3 [overflow-wrap:anywhere]">
                  {actor?.displayName ?? t('app:notSignedIn')}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="min-h-12 px-3 sm:hidden">
                    <span>{t('common:language')}</span>
                    <span
                      className="ml-auto text-muted-foreground"
                      lang={language}
                    >
                      {language === 'vi' ? 'Tiếng Việt' : 'English'}
                    </span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup
                      aria-label={t('common:language')}
                      value={language}
                      onValueChange={(next) => {
                        const selected = normalizeLanguage(next);
                        if (selected) void selectLanguage(selected, i18n);
                      }}
                    >
                      <DropdownMenuRadioItem
                        className="min-h-12"
                        lang="vi"
                        value="vi"
                      >
                        Tiếng Việt
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem
                        className="min-h-12"
                        lang="en"
                        value="en"
                      >
                        English
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                {actor?.isActive && onChangePassword && (
                  <DropdownMenuItem
                    className="min-h-12 px-3"
                    onSelect={() => {
                      // Let the menu release its modal focus scope before opening a dialog.
                      window.setTimeout(onChangePassword, 0);
                    }}
                  >
                    {t('common:changePassword')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="min-h-12 px-3"
                  disabled={isSigningOut}
                  onSelect={() => {
                    if (guard) guard.requestAction(() => void handleSignOut());
                    else void handleSignOut();
                  }}
                >
                  <LogOut className="mr-2 size-4" />
                  {isSigningOut ? t('app:signingOut') : t('app:signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
};
