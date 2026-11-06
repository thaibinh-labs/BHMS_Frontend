import type { ReactNode } from 'react';
import { useLocation } from 'react-router';

import {
  PageShell,
  backToListAction,
  type PageAction,
  type PageWidth,
} from '@/components/layouts';

import { useAccessScope } from '../hooks/use-access-scope';
import { accessListHref } from '../lib/access-navigation';

/** Feature composition only; authority and commands remain in the owning editor. */
export const AccessPage = ({
  title = 'Phân quyền',
  back = false,
  showScope = true,
  width = 'wide',
  actions = [],
  children,
}: {
  title?: string;
  back?: boolean;
  showScope?: boolean;
  width?: PageWidth;
  actions?: readonly PageAction[];
  children: ReactNode;
}) => {
  const { context } = useAccessScope();
  const { search } = useLocation();
  const list = accessListHref(search, context.contextSearch);

  return (
    <PageShell
      title={title}
      contentWidth={width}
      headingPresentation={back ? 'compact' : 'hidden'}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        ...(back ? [{ label: 'Phân quyền', href: list }] : []),
        { label: title },
      ]}
      actions={[...(back ? [backToListAction(list)] : []), ...actions]}
    >
      {showScope && context.status === 'ready' && (
        <p
          aria-label="Phạm vi hiện tại"
          className="break-words text-metadata text-muted-foreground"
        >
          {context.property
            ? `${context.property.code} · ${context.property.name}`
            : 'Quản trị toàn hệ thống'}
        </p>
      )}
      {children}
    </PageShell>
  );
};
