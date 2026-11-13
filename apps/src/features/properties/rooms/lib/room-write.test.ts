import { buildingsApi } from '@/features/properties/api/building-queries';
import { floorsApi } from '@/features/properties/api/floor-queries';
import { getProperty } from '@/features/properties/api/properties';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';

import { writeRoom } from './room-write';

vi.mock('@/features/properties/api/properties', () => ({
  getProperty: vi.fn(),
}));

const propertyId = '10000000-0000-4000-8000-000000000001';
const buildingId = '30000000-0000-4000-8000-000000000001';
const floorId = '40000000-0000-4000-8000-000000000001';
const t = ((key: string) => key) as Parameters<typeof writeRoom>[1];
const status = (value: 'active' | 'inactive') => ({ status: value }) as never;
const room = {
  id: '20000000-0000-4000-8000-000000000001',
  buildingId,
  floorId,
  status: 'inactive',
  version: 3,
} as RoomRead;
const lifecycle = (snapshot: RoomRead, current = () => true) =>
  writeRoom(
    {
      propertyId,
      mode: 'lifecycle',
      snapshot,
      detail: { buildingId: null, floorId: null },
      input: { reason: 'Reason', version: 3 },
      current,
    },
    t,
  );

beforeEach(() => {
  vi.mocked(getProperty).mockReset().mockResolvedValue(status('active'));
  vi.spyOn(buildingsApi, 'detail').mockResolvedValue(status('active'));
  vi.spyOn(floorsApi, 'detail').mockResolvedValue(status('active'));
  vi.spyOn(roomsApi, 'reactivate').mockResolvedValue(room);
  vi.spyOn(roomsApi, 'deactivate').mockResolvedValue(room);
});

test.each([
  [
    'Property',
    () => vi.mocked(getProperty).mockResolvedValue(status('inactive')),
  ],
  [
    'Building',
    () => vi.mocked(buildingsApi.detail).mockResolvedValue(status('inactive')),
  ],
  [
    'Floor',
    () => vi.mocked(floorsApi.detail).mockResolvedValue(status('inactive')),
  ],
])(
  'reactivation is refused while its %s is inactive',
  async (_name, arrange) => {
    arrange();
    await expect(lifecycle(room)).rejects.toMatchObject({
      kind: 'lifecycle-conflict',
      title: 'properties:thePropertyAndLocationMustBeActive',
    });
    expect(roomsApi.reactivate).not.toHaveBeenCalled();
  },
);

test('deactivation skips ancestor activity checks', async () => {
  vi.mocked(getProperty).mockResolvedValue(status('inactive'));
  await lifecycle({ ...room, status: 'available' });
  expect(buildingsApi.detail).not.toHaveBeenCalled();
  expect(roomsApi.deactivate).toHaveBeenCalledWith(propertyId, room.id, {
    reason: 'Reason',
    version: 3,
  });
});

test('a scope change during ancestor reads prevents the write', async () => {
  let current = true;
  vi.mocked(getProperty).mockImplementation(async () => {
    current = false;

    return status('active');
  });
  await expect(lifecycle(room, () => current)).rejects.toMatchObject({
    kind: 'forbidden',
  });
  expect(roomsApi.reactivate).not.toHaveBeenCalled();
});
