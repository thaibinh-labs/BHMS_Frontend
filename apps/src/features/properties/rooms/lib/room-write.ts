import { buildingsApi } from '@/features/properties/api/building-queries';
import { floorsApi } from '@/features/properties/api/floor-queries';
import { getProperty } from '@/features/properties/api/properties';
import {
  roomCreateSchema,
  roomLifecycleSchema,
  roomUpdateSchema,
  type RoomRead,
} from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';

import type { RoomFormProps } from '../hooks/room-form-props';

export const writeRoom = async ({
  propertyId,
  mode,
  snapshot,
  detail,
  input,
  current,
}: {
  propertyId: string;
  mode: RoomFormProps['mode'];
  snapshot?: RoomRead;
  detail: { buildingId: string | null; floorId: string | null };
  input: unknown;
  current: () => boolean;
}) => {
  const requireCurrent = () => {
    if (!current())
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Phiên hoặc phạm vi đã thay đổi. Mở lại biểu mẫu để tiếp tục.',
        fieldErrors: {},
      };
  };

  requireCurrent();
  const parent = await getProperty(propertyId);
  const needActive = mode !== 'lifecycle' || snapshot?.status === 'inactive';
  const buildingId =
    mode === 'lifecycle' ? snapshot?.buildingId : detail.buildingId;
  const floorId = mode === 'lifecycle' ? snapshot?.floorId : detail.floorId;

  if (needActive) {
    const building = buildingId
      ? await buildingsApi.detail(propertyId, buildingId)
      : null;
    const floor =
      buildingId && floorId
        ? await floorsApi.detail(propertyId, buildingId, floorId)
        : null;
    if (
      parent.status !== 'active' ||
      (building && building.status !== 'active') ||
      (floor && floor.status !== 'active')
    )
      throw {
        kind: 'lifecycle-conflict',
        status: 409,
        title: 'Khu trọ và vị trí phải đang hoạt động.',
        fieldErrors: {},
      };
  }

  requireCurrent();
  if (mode === 'create')
    return roomsApi.create(propertyId, roomCreateSchema.parse(input));
  if (mode === 'edit')
    return roomsApi.update(
      propertyId,
      snapshot!.id,
      roomUpdateSchema.parse(input),
    );

  return snapshot!.status === 'available'
    ? roomsApi.deactivate(
        propertyId,
        snapshot!.id,
        roomLifecycleSchema.parse(input),
      )
    : roomsApi.reactivate(
        propertyId,
        snapshot!.id,
        roomLifecycleSchema.parse(input),
      );
};
