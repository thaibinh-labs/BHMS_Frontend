import { Navigate, useSearchParams } from 'react-router';

import { LanguageSelector } from '@/components/language-selector';
import { AuthLayout } from '@/components/layouts/auth-layout';
import { Spinner } from '@/components/ui/spinner';
import {
  LoginForm,
  getSafeRedirectTo,
} from '@/features/auth/components/login-form';
import { SessionUnavailable } from '@/lib/auth';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

const LoginRoute = () => {
  const t = useTranslate();
  const { actor, status } = useSession();
  const [searchParams] = useSearchParams();

  if (status === 'loading') {
    return (
      <AuthLayout title={t('common:signIn')}>
        <div
          className="flex justify-center gap-3 py-6"
          role="status"
          aria-busy="true"
        >
          <Spinner size="lg" />
          <span>{t('common:verifyingYourSession')}</span>
        </div>
      </AuthLayout>
    );
  }

  if (status === 'unavailable') return <SessionUnavailable />;

  if (actor)
    return (
      <Navigate
        replace
        to={getSafeRedirectTo(searchParams.get('redirectTo'))}
      />
    );

  return (
    <AuthLayout title={t('common:signIn')}>
      <LanguageSelector />
      <LoginForm />
    </AuthLayout>
  );
};

export default LoginRoute;
