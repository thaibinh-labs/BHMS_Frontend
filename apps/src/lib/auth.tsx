import { Navigate, useLocation } from 'react-router';

import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useSession } from '@/lib/session/session-provider';

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { actor, status, sessionEndReason } = useSession();

  if (status === 'loading') {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-brand-gradient p-4 text-brand-foreground sm:p-6"
        role="status"
      >
        <Spinner size="lg" />
      </div>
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
