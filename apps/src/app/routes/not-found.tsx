import { dedicatedPageContracts } from '@/app/page-catalog';
import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';

const NotFoundRoute = () => (
  <RecoveryLayout title={dedicatedPageContracts.notFound.title}>
    <p>404 · Đường dẫn này không tồn tại trong BHMS.</p>
    <Link to={paths.home.getHref()} replace>
      Về trang đăng nhập
    </Link>
  </RecoveryLayout>
);

export default NotFoundRoute;
