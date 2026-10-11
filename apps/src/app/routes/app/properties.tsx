import { useLocation } from 'react-router';

import { PageShell } from '@/components/layouts';
import { ForbiddenState, UnavailableState } from '@/components/states';
import { QueryState } from '@/features/access/components/access-common';
import { propertyRouteContext } from '@/features/properties/lib/property-navigation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

const PropertiesRoute = () => {
  const location = useLocation();
  const route = propertyRouteContext(location.pathname, location.search);
  const context = usePropertyContext();
  const { actor } = useSession();
  const denied =
    route.kind === 'invalid' ||
    (route.kind === 'create' &&
      (!actor?.hasGlobalPropertyAccess ||
        !actor.globalCapabilities.includes('property.create')));
  return (
    <PageShell
      title="Quản lý khu trọ"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng' },
      ]}
    >
      {denied ? (
        <ForbiddenState description="Phạm vi hoặc quyền thực hiện không hợp lệ." />
      ) : route.kind === 'selected' && context.status !== 'ready' ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <UnavailableState description="Trang quản lý đang được chuẩn bị. Chưa có thao tác ghi dữ liệu tại trang này." />
      )}
    </PageShell>
  );
};
export default PropertiesRoute;
