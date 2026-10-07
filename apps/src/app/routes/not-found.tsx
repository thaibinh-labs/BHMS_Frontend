import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';

const NotFoundRoute = () => (
  <div className="flex min-h-screen items-center justify-center bg-brand-gradient p-4 sm:p-6">
    <div className="recovery-surface flex flex-col items-center gap-4 text-center">
      <h1 className="text-page-title">404 - Không tìm thấy trang</h1>
      <p>Đường dẫn này không tồn tại trong BHMS.</p>
      <Link to={paths.home.getHref()} replace>
        Về trang đăng nhập
      </Link>
    </div>
  </div>
);

export default NotFoundRoute;
