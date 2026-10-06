import { NavLink } from 'react-router';

import {
  appRouteCatalog,
  canViewAppRoute,
  type NavigationSection,
} from '@/app/route-catalog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip/tooltip';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

const sectionLabels: Record<NavigationSection, string> = {
  reports: 'Báo cáo',
  operations: 'Vận hành',
  administration: 'Quản trị',
};
const sections: NavigationSection[] = [
  'reports',
  'operations',
  'administration',
];

export const SidebarNav = ({ collapsed = false }: { collapsed?: boolean }) => {
  const { actor } = useSession();
  const context = useOptionalPropertyContext();
  return (
    <TooltipProvider delayDuration={250}>
      <nav
        aria-label="Điều hướng chính"
        className={cn(
          'min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4',
          collapsed && 'px-0 [scrollbar-gutter:stable_both-edges]',
        )}
      >
        {sections.map((section) => {
          const items = appRouteCatalog.filter(
            (item) =>
              item.navigationSection === section &&
              canViewAppRoute(actor, item, context),
          );
          if (!items.length) return null;
          return (
            <section
              key={section}
              aria-label={sectionLabels[section]}
              className={collapsed ? 'w-full' : undefined}
            >
              {!collapsed && (
                <h2 className="mb-1 px-3 text-label font-semibold uppercase tracking-wide text-muted-foreground">
                  {sectionLabels[section]}
                </h2>
              )}
              <div
                className={cn(
                  'space-y-1',
                  collapsed && 'flex w-full flex-col items-center',
                )}
              >
                {items.map((item) => {
                  const Icon = item.icon;
                  const activeClasses =
                    'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground';
                  return collapsed ? (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <NavLink
                          end={item.path === ''}
                          to={`${item.href}${context?.contextSearch ?? ''}`}
                          aria-label={item.label}
                          className={({ isActive }) =>
                            cn(
                              'mx-auto flex size-10 items-center justify-center rounded-control p-0 text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                              isActive && activeClasses,
                            )
                          }
                        >
                          <Icon
                            aria-hidden="true"
                            className="size-5 shrink-0"
                          />
                        </NavLink>
                      </TooltipTrigger>
                      <TooltipContent side="right">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <NavLink
                      end={item.path === ''}
                      key={item.id}
                      to={`${item.href}${context?.contextSearch ?? ''}`}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-10 items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                          isActive && activeClasses,
                        )
                      }
                    >
                      <Icon aria-hidden="true" className="size-5 shrink-0" />
                      <span className="min-w-0 truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </section>
          );
        })}
      </nav>
    </TooltipProvider>
  );
};
