import { Navigate, useLocation } from 'react-router';

import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

export const SessionUnavailable = () => {
  const t = useTranslate();
  const { retryRestore, endLocalSession } = useSession();

  return (
    <RecoveryLayout title={t('auth:couldNotVerifyYourSession')}>
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="alert"
      >
        <p className="max-w-md text-sm text-muted-foreground">
          {t('auth:serviceUnavailableYouAreStillSignedIn')}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={retryRestore}>{t('common:tryAgain')}</Button>
          <Button onClick={() => endLocalSession()} variant="outline">
            {t('common:signIn')}
          </Button>
        </div>
      </div>
    </RecoveryLayout>
  );
};

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslate();
  const location = useLocation();
  const { actor, status, sessionEndReason } = useSession();

  if (status === 'unavailable') return <SessionUnavailable />;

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
            ? paths.auth.login.getHref()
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
