import { Navigate, useLocation } from 'react-router';

import { paths } from '@/config/paths';

/**
 * Gate 1 intentionally exposes no browser session implementation. Foundation
 * A3 replaces this temporary guard with the BHMS CurrentActor/SessionPort
 * contract. Until then every protected route fails closed at the login
 * placeholder.
 */
export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  void children;

  return <Navigate to={paths.auth.login.getHref(location.pathname)} replace />;
};
