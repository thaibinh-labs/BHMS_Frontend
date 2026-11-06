import { Navigate, useLocation } from 'react-router';

import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslate();
  const location = useLocation();
  const { actor, status, sessionEndReason } = useSession();

  if (status === 'loading') {
    return (
      <RecoveryLayout title={t('common:verifyingYourSession')}>
        <div
          role="status"
          aria-label={t('common:verifyingYourSession')}
          aria-busy="true"
        >
          <Spinner size="lg" />
        </div>
      </RecoveryLayout>
    );
  }

  if (!actor) {
    return (
      <Navigate
        to={
          sessionEndReason === 'password-changed'
            ? '/login?passwordChanged=1'
            : paths.auth.login.getHref(
                `${location.pathname}${location.search}${location.hash}`,
              )
        }
        replace
      />
    );
  }

  return <>{children}</>;
};
