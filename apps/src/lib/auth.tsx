import { Navigate, useLocation } from 'react-router';

import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useSession } from '@/lib/session/session-provider';

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { actor, status, sessionEndReason } = useSession();

  if (status === 'loading') {
    return (
      <RecoveryLayout title="Đang xác thực phiên đăng nhập…">
        <div
          role="status"
          aria-label="Đang xác thực phiên đăng nhập…"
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
