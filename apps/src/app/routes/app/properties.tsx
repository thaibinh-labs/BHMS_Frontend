import { useLocation } from 'react-router';

import { PageShell } from '@/components/layouts';
import {
  QueryState,
  ForbiddenState,
  UnavailableState,
} from '@/components/states';
import { RoomMeters } from '@/features/billing/components/room-meters';
import { RoomContractHistory } from '@/features/contracts/components/room-contract-history';
import { BuildingDetail } from '@/features/properties/hierarchy/components/building-detail';
import { BuildingCreate } from '@/features/properties/hierarchy/components/building-form';
import { FloorDetail } from '@/features/properties/hierarchy/components/floor-detail';
import { FloorCreate } from '@/features/properties/hierarchy/components/floor-form';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import { PropertyDetail } from '@/features/properties/property/components/property-detail';
import { PropertyCreate } from '@/features/properties/property/components/property-form';
import { PropertyList } from '@/features/properties/property/components/property-list';
import {
  RoomCreate,
  RoomDetail,
  RoomList,
} from '@/features/properties/rooms/components/room-pages';
import {
  RoomRelatedProvider,
  type RoomRelated,
} from '@/features/properties/rooms/components/room-related';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

const roomRelated: RoomRelated = ({ propertyId, roomId, roomCode }) => (
  <>
    <RoomMeters propertyId={propertyId} roomId={roomId} roomCode={roomCode} />
    <RoomContractHistory propertyId={propertyId} roomId={roomId} />
  </>
);

const PropertiesPage = () => {
  const t = useTranslate();
  const location = useLocation();

  const route = propertyRouteContext(location.pathname, location.search);

  const context = usePropertyContext();
  const { actor } = useSession();

  const denied = route.kind === 'invalid';
  if (!denied && route.kind === 'directory')
    return <PropertyList key={actor?.id} />;
  if (!denied && route.kind === 'create')
    return <PropertyCreate key={actor?.id} />;

  if (route.kind === 'selected' && route.canonical) {
    const key = `${actor?.id}:${route.propertyId}`;

    switch (route.target) {
      case 'room-list':
        return <RoomList key={key} propertyId={route.propertyId} />;
      case 'room-create':
        return <RoomCreate key={key} propertyId={route.propertyId} />;
      case 'room-detail':
        return (
          <RoomDetail
            key={`${key}:${route.roomId}`}
            propertyId={route.propertyId}
            id={route.roomId}
          />
        );
      case 'property-detail':
        return <PropertyDetail key={key} id={route.propertyId} />;
      case 'building-create':
        return <BuildingCreate key={key} propertyId={route.propertyId} />;
      case 'building-detail':
        return (
          <BuildingDetail
            key={`${key}:${route.buildingId}`}
            propertyId={route.propertyId}
            id={route.buildingId}
          />
        );
      case 'floor-create':
        return (
          <FloorCreate
            key={`${key}:${route.buildingId}:new`}
            propertyId={route.propertyId}
            buildingId={route.buildingId}
          />
        );
      case 'floor-detail':
        return (
          <FloorDetail
            key={`${key}:${route.buildingId}:${route.floorId}`}
            propertyId={route.propertyId}
            buildingId={route.buildingId}
            id={route.floorId}
          />
        );
    }
  }

  return (
    <PageShell
      title={t('common:manageProperties')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms') },
      ]}
    >
      {denied ? (
        <ForbiddenState
          description={t('app:theScopeOrRequiredPermissionIsInvalid')}
        />
      ) : route.kind === 'selected' && context.status !== 'ready' ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <UnavailableState
          description={t('app:thisManagementPageIsBeingPreparedNoDataCanBe')}
        />
      )}
    </PageShell>
  );
};

// Room pages show the Room's Meters and Contracts without Properties importing those modules.
const PropertiesRoute = () => (
  <RoomRelatedProvider value={roomRelated}>
    <PropertiesPage />
  </RoomRelatedProvider>
);

export default PropertiesRoute;
