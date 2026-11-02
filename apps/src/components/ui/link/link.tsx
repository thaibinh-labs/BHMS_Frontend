import { Link as RouterLink, LinkProps } from 'react-router';

import { cn } from '@/utils/cn';

import { standaloneLinkDecoration } from './link-decoration';

export const Link = ({ className, children, ...props }: LinkProps) => {
  return (
    <RouterLink
      className={cn(
        'text-muted-foreground hover:text-foreground',
        standaloneLinkDecoration,
        className,
      )}
      {...props}
    >
      {children}
    </RouterLink>
  );
};
