import { NavLink } from 'react-router';

// eslint-disable-next-line import/no-restricted-paths
import { appRouteCatalog, type NavigationSection } from '@/app/route-catalog';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

const sectionLabels: Record<NavigationSection, string> = {
  operations: 'Vận hành',
  reports: 'Báo cáo',
  administration: 'Quản trị',
};
const sections: NavigationSection[] = [
  'operations',
  'reports',
  'administration',
];

export const SidebarNav = () => {
  const { canAny } = useSession();
  return (
    <nav aria-label="Điều hướng chính" className="space-y-5">
      {sections.map((section) => {
        const items = appRouteCatalog.filter(
          (item) =>
            item.navigationSection === section &&
            canAny(item.requiredCapabilities),
        );
        if (!items.length) return null;
        return (
          <section key={section} aria-label={sectionLabels[section]}>
            <h2 className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {sectionLabels[section]}
            </h2>
            <div className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    end={item.path === ''}
                    key={item.id}
                    to={item.href}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                        isActive &&
                          'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                      )
                    }
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );
};
