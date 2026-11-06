import { NavLink } from 'react-router';

import {
  getAppRoutes,
  canViewAppRoute,
  getAppRouteHref,
  type AppRouteMetadata,
  type NavigationSection,
} from '@/app/route-catalog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip/tooltip';
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

const sectionLabels = (
  t: Translate = translate,
): Record<NavigationSection, string> => ({
  reports: t('common:reports'),
  operations: t('app:operations'),
  administration: t('app:administration'),
});

const sections: NavigationSection[] = [
  'reports',
  'operations',
  'administration',
];

const SidebarNavItem = ({
  item,
  collapsed,
  contextSearch,
}: {
  item: AppRouteMetadata;
  collapsed: boolean;
  contextSearch: string;
}) => {
  const Icon = item.icon;
  const activeClasses =
    'relative before:absolute before:bottom-3 before:left-0 before:top-3 before:w-0.5 before:rounded-detail before:bg-ocean-500 bg-sidebar-accent text-sidebar-accent-foreground hover:bg-ocean-700 hover:text-white';
  const link = (
    <NavLink
      end={item.path === ''}
      to={getAppRouteHref(item, contextSearch)}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          collapsed
            ? 'mx-auto flex h-11 w-11 items-center justify-center gap-0 rounded-control p-0 text-brand-muted transition-[width,padding,gap,color,background-color] duration-standard ease-standard hover:bg-ocean-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
            : 'flex min-h-11 min-w-0 w-full items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium text-brand-muted transition-[width,padding,gap,color,background-color] duration-standard ease-standard hover:bg-ocean-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
          isActive && activeClasses,
        )
      }
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span
        className={cn(
          'min-w-0 truncate transition-[max-width,opacity] duration-standard ease-standard',
          collapsed ? 'max-w-0 opacity-0' : 'max-w-[12rem] opacity-100',
        )}
      >
        {item.label}
      </span>
    </NavLink>
  );
  const needsTooltip = collapsed || item.label.length > 22;
  if (!needsTooltip) return link;

  return (
    <Tooltip>
      {/* Keep the NavLink outside Radix's Slot className merge. */}
      <TooltipTrigger asChild>
        <span className="block">{link}</span>
      </TooltipTrigger>
      <TooltipContent
        align={collapsed ? 'center' : 'start'}
        className="max-w-64 whitespace-normal break-words"
        side="right"
      >
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
};

export const SidebarNav = ({ collapsed = false }: { collapsed?: boolean }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = useOptionalPropertyContext();

  return (
    <TooltipProvider delayDuration={250}>
      <nav
        aria-label={t('app:mainNavigation')}
        className={cn(
          'min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4',
          collapsed && 'px-0 [scrollbar-gutter:stable_both-edges]',
        )}
      >
        {sections.map((section) => {
          const items = getAppRoutes(t).filter(
            (item) =>
              item.navigationSection === section &&
              canViewAppRoute(actor, item, context),
          );
          if (!items.length) return null;

          return (
            <section
              key={section}
              aria-label={sectionLabels(t)[section]}
              className={collapsed ? 'w-full' : undefined}
            >
              <h2
                className={cn(
                  'overflow-hidden px-3 text-xs font-semibold uppercase tracking-wide text-brand-muted transition-[max-height,margin,opacity] duration-standard ease-standard',
                  collapsed
                    ? 'mb-0 max-h-0 opacity-0'
                    : 'mb-2 max-h-5 opacity-100',
                )}
              >
                {sectionLabels(t)[section]}
              </h2>
              <div
                className={cn(
                  'space-y-1',
                  collapsed && 'flex w-full flex-col items-center',
                )}
              >
                {items.map((item) => (
                  <SidebarNavItem
                    collapsed={collapsed}
                    contextSearch={
                      context?.navigationSearch ?? context?.contextSearch ?? ''
                    }
                    item={item}
                    key={item.id}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </nav>
    </TooltipProvider>
  );
};
