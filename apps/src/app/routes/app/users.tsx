import { useLocation, useParams } from 'react-router';

import { UserWorkspace } from '@/app/users/user-workspace';
import { PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { UserCreate } from '@/features/users/components/user-create';
import { UserList } from '@/features/users/components/user-list';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { AdministrationRoute } from './administration-route';

const UsersRoute = () => {
  const t = useTranslate();
  const { userId } = useParams();
  const { actor } = useSession();

  const create = /^\/app\/users\/new\/?$/.test(useLocation().pathname);

  return (
    <AdministrationRoute routeId="users">
      {userId && !uuidSchema.safeParse(userId).success ? (
        <PageShell
          title={t('app:userNotFound')}
          breadcrumbs={[
            { label: t('common:users'), href: '/app/users?scope=all' },
            { label: t('common:dataNotFound') },
          ]}
        >
          <EmptyState
            title={t('common:dataNotFound')}
            description={t('app:theUserIsInvalidOrOutsideYourAccessScope')}
          />
        </PageShell>
      ) : (
        <div key={actor?.id}>
          {create ? (
            <UserCreate />
          ) : userId ? (
            <UserWorkspace id={userId} />
          ) : (
            <UserList />
          )}
        </div>
      )}
    </AdministrationRoute>
  );
};

export default UsersRoute;
