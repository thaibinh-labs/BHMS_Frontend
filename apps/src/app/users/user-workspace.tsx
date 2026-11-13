import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, History } from 'lucide-react';
import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import {
  EntitySummary,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { auditEntry } from '@/config/audit-entry';
import { auditHref } from '@/config/audit-navigation';
import { UserAccessPanel } from '@/features/access/components/user-editor';
import { usersApi, type UserAccount } from '@/features/users/api/users';
import { usersKeys } from '@/features/users/api/users-keys';
import { AccountPanel } from '@/features/users/components/account-panel';
import {
  isUserTabNavigation,
  userWorkspaceReturnHref,
} from '@/features/users/lib/user-navigation';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { usePreservedNavigation } from '@/lib/unsaved-changes';

const DraftPanel = ({
  value,
  active,
  children,
}: {
  value: string;
  active: boolean;
  children: React.ReactNode;
}) => {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    if (ref.current) ref.current.inert = !active;
  }, [active]);

  return (
    <TabsContent
      forceMount
      value={value}
      ref={ref}
      className="data-[state=inactive]:hidden"
    >
      {children}
    </TabsContent>
  );
};

export const UserWorkspace = ({ id }: { id: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { search } = useLocation();
  const [params, setParams] = useSearchParams();

  const client = useQueryClient();

  const key = usersKeys.account(actor, id);

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => usersApi.detail(id, signal),
  });

  const [revision, setRevision] = React.useState<string>();
  const [accountBusy, setAccountBusy] = React.useState(false);
  const [accessBusy, setAccessBusy] = React.useState(false);

  usePreservedNavigation(isUserTabNavigation);

  React.useEffect(() => {
    if (query.data) setRevision(query.data.accessVersion);
  }, [query.data]);

  const tab = params.get('tab') === 'access' ? 'access' : 'account';

  const requestedTab = React.useRef(tab);

  requestedTab.current = tab;
  const authorizedData = ![403, 404].includes(
    (query.error as ApiError | null)?.status ?? 0,
  )
    ? query.data
    : undefined;

  const committed = (next: UserAccount) => {
    setRevision(next.accessVersion);
    client.setQueryData(key, next);
  };

  const back = userWorkspaceReturnHref(search);

  return (
    <PageShell
      title={authorizedData?.displayName ?? t('app:userInformation')}
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        {
          label: back.startsWith('/app/access')
            ? t('common:access')
            : t('common:users'),
          href: back,
        },
        { label: authorizedData?.displayName ?? t('app:userInformation') },
      ]}
      actions={[
        backToListAction(back, t),
        ...(authorizedData &&
        actor?.isActive &&
        actor.hasGlobalPropertyAccess &&
        actor.globalCapabilities.includes('audit.read')
          ? [
              {
                id: 'user-history',
                kind: 'link' as const,
                label: t('app:userHistory'),
                shortLabel: t('common:history'),
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  null,
                  'User',
                  id,
                  `/app/users/${id}?scope=all&tab=${tab}`,
                ),
              },
              {
                id: 'actor-history',
                kind: 'link' as const,
                label: t('app:userActions'),
                shortLabel: t('common:actions'),
                icon: <Activity aria-hidden="true" />,
                to: auditHref({
                  propertyId: null,
                  filters: { actorId: id },
                  range: 'recent',
                  returnTo: `/app/users/${id}?scope=all&tab=${tab}`,
                }),
              },
            ]
          : []),
      ]}
    >
      {!authorizedData ? (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
          <EntitySummary
            name={authorizedData.displayName}
            status={
              <StatusBadge
                label={
                  authorizedData.isActive
                    ? t('common:active')
                    : t('common:inactive')
                }
                tone={authorizedData.isActive ? 'success' : 'secondary'}
              />
            }
            metadata={
              authorizedData.isGlobalOwner
                ? t('common:systemWideOwner')
                : t('app:valueAssignedProperties', {
                    count: authorizedData.assignments.length,
                  })
            }
          />
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value === requestedTab.current) return;
              requestedTab.current = value;
              setParams((current) => {
                const next = new URLSearchParams(current);
                next.set('tab', value);

                return next;
              });
            }}
          >
            <TabsList aria-label={t('app:userInformation')}>
              <TabsTrigger value="account">{t('common:account')}</TabsTrigger>
              <TabsTrigger value="access">{t('common:access')}</TabsTrigger>
            </TabsList>
            <DraftPanel value="account" active={tab === 'account'}>
              <AccountPanel
                initial={authorizedData}
                revision={revision ?? authorizedData.accessVersion}
                active={tab === 'account'}
                siblingBusy={accessBusy}
                onBusyChange={setAccountBusy}
                committed={committed}
              />
            </DraftPanel>
            <DraftPanel value="access" active={tab === 'access'}>
              <UserAccessPanel
                embedded
                userId={id}
                active={tab === 'access'}
                targetRevision={revision ?? authorizedData.accessVersion}
                siblingBusy={accountBusy}
                onBusyChange={setAccessBusy}
                onCommitted={(next) => setRevision(next.accessVersion)}
              />
            </DraftPanel>
          </Tabs>
        </>
      )}
    </PageShell>
  );
};
