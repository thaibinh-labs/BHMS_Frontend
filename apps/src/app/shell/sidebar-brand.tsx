import { Link } from 'react-router';

import { BHMSLogo } from '@/components/brand/bhms-logo';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

export const SidebarBrand = ({
  collapsed = false,
  compact = false,
  className,
}: {
  collapsed?: boolean;
  compact?: boolean;
  className?: string;
}) => {
  const t = useTranslate();

  return (
    <Link
      aria-label={t('app:bHMSHome')}
      className={cn(
        'inline-flex min-h-11 min-w-11 shrink-0 items-center overflow-hidden rounded-control px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        collapsed || compact ? 'justify-center' : 'justify-start',
        className,
      )}
      to={paths.app.root.getHref()}
    >
      <BHMSLogo
        showName={!compact}
        markClassName={cn(
          'rounded-full bg-white p-0.5 shadow-sm',
          compact ? 'size-7' : 'size-9',
        )}
        nameClassName={cn(
          'overflow-hidden whitespace-nowrap text-brand-foreground opacity-100 transition-[max-width,opacity] duration-standard ease-standard [&>span]:text-brand-foreground',
          collapsed ? 'max-w-0 opacity-0' : 'max-w-[6rem]',
        )}
        className={cn(
          'transition-[gap] duration-standard ease-standard',
          collapsed ? 'gap-0' : 'gap-1',
        )}
      />
    </Link>
  );
};
