import { NavLink } from 'react-router';

import { getNavigationItems } from '@/app/route-catalog';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

export const AppNavigation = ({
  surface,
}: {
  surface: 'sidebar' | 'mobile';
}) => {
  const { can } = useSession();
  const items = getNavigationItems(surface).filter((item) =>
    can(item.requiredCapability),
  );

  return (
    <nav
      aria-label={
        surface === 'sidebar' ? 'Điều hướng chính' : 'Điều hướng di động'
      }
      className={
        surface === 'sidebar' ? 'space-y-1' : 'flex gap-2 overflow-x-auto'
      }
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground',
                isActive && 'bg-muted text-foreground',
              )
            }
            key={item.id}
            to={item.href}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
