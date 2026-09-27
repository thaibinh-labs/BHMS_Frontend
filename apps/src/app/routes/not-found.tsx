import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';

const NotFoundRoute = () => (
  <div className="mt-52 flex flex-col items-center font-semibold">
    <h1>404 - Không tìm thấy trang</h1>
    <p>Đường dẫn này không tồn tại trong Rentix.</p>
    <Link to={paths.home.getHref()} replace>
      Về trang đăng nhập
    </Link>
  </div>
);

export default NotFoundRoute;
