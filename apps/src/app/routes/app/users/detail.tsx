import { useParams } from 'react-router';

import { UserWorkspace } from '@/app/users/user-workspace';
import { PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { appHref } from '@/config/paths';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

const UserDetailPage = () => {
  const t = useTranslate();
  const { actor } = useSession();
  const userId = useParams().userId!;

  if (!uuidSchema.safeParse(userId).success)
    return (
      <PageShell
        title={t('app:userNotFound')}
        breadcrumbs={[
          {
            label: t('common:users'),
            href: appHref('users', {}, { scope: 'all' }),
          },
          { label: t('common:dataNotFound') },
        ]}
      >
        <EmptyState
          title={t('common:dataNotFound')}
          description={t('app:theUserIsInvalidOrOutsideYourAccessScope')}
        />
      </PageShell>
    );

  return (
    <div key={actor?.id}>
      <UserWorkspace id={userId} />
    </div>
  );
};

export default UserDetailPage;
