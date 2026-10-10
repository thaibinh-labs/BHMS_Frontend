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
      <AuthLayout title="Đăng nhập">
        <div
          className="flex justify-center gap-3 py-6"
          role="status"
          aria-busy="true"
        >
          <Spinner size="lg" />
          <span>Đang xác thực phiên đăng nhập…</span>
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
    <AuthLayout title="Đăng nhập">
      <LoginForm />
    </AuthLayout>
  );
};

export default LoginRoute;
