import { useLocation } from 'react-router';

import { PageShell } from '@/components/layouts';
import { ForbiddenState, UnavailableState } from '@/components/states';
import { QueryState } from '@/features/access/components/access-common';
import { BuildingDetail } from '@/features/properties/components/building-detail';
import { BuildingCreate } from '@/features/properties/components/building-form';
import { FloorDetail } from '@/features/properties/components/floor-detail';
import { FloorCreate } from '@/features/properties/components/floor-form';
import { PropertyDetail } from '@/features/properties/components/property-detail';
import { PropertyCreate } from '@/features/properties/components/property-form';
import { PropertyList } from '@/features/properties/components/property-list';
import { propertyRouteContext } from '@/features/properties/lib/property-navigation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

const PropertiesRoute = () => {
  const location = useLocation();
  const route = propertyRouteContext(location.pathname, location.search);
  const context = usePropertyContext();
  const { actor } = useSession();
  const denied = route.kind === 'invalid';
  if (!denied && route.kind === 'directory')
    return <PropertyList key={actor?.id} />;
  if (!denied && route.kind === 'create')
    return <PropertyCreate key={actor?.id} />;
  if (!denied && route.kind === 'selected' && !route.future && route.canonical)
    return (
      <PropertyDetail
        key={`${actor?.id}:${route.propertyId}`}
        id={route.propertyId}
      />
    );
  if (!denied && route.kind === 'selected' && route.canonical && route.future) {
    const segments = location.pathname.split('/').filter(Boolean);
    const buildingId = segments[4];
    if (segments.length === 5)
      return buildingId === 'new' ? (
        <BuildingCreate
          key={`${actor?.id}:${route.propertyId}`}
          propertyId={route.propertyId}
        />
      ) : (
        <BuildingDetail
          key={`${actor?.id}:${route.propertyId}:${buildingId}`}
          propertyId={route.propertyId}
          id={buildingId}
        />
      );
  }
  if (!denied && route.kind === 'selected' && route.canonical && route.future) {
    const segments = location.pathname.split('/').filter(Boolean);
    if (segments.length === 7) {
      const buildingId = segments[4];
      const floorId = segments[6];
      const key = `${actor?.id}:${route.propertyId}:${buildingId}:${floorId}`;
      return floorId === 'new' ? (
        <FloorCreate
          key={key}
          propertyId={route.propertyId}
          buildingId={buildingId}
        />
      ) : (
        <FloorDetail
          key={key}
          propertyId={route.propertyId}
          buildingId={buildingId}
          id={floorId}
        />
      );
    }
  }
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
