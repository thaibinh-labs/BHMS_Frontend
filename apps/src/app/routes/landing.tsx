import { Navigate } from 'react-router';

import { paths } from '@/config/paths';

const LandingRoute = () => <Navigate to={paths.auth.login.getHref()} replace />;

export default LandingRoute;
