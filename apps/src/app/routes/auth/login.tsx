import { Navigate, useSearchParams } from 'react-router';

import { AuthLayout } from '@/components/layouts/auth-layout';
import { Spinner } from '@/components/ui/spinner';
import {
  LoginForm,
  getSafeRedirectTo,
} from '@/features/auth/components/login-form';
import { useSession } from '@/lib/session/session-provider';

const LoginRoute = () => {
  const { actor, status } = useSession();
  const [searchParams] = useSearchParams();

  if (status === 'loading') {
    return (
      <AuthLayout title="Đăng nhập BHMS">
        <div className="flex justify-center py-6" role="status">
          <Spinner size="lg" />
        </div>
      </AuthLayout>
    );
  }

  if (actor)
    return (
      <Navigate
        replace
        to={getSafeRedirectTo(searchParams.get('redirectTo'))}
      />
    );

  return (
    <AuthLayout title="Đăng nhập BHMS">
      <LoginForm />
    </AuthLayout>
  );
};

export default LoginRoute;
