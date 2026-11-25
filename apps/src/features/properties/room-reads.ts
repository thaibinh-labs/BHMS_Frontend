// Read-only collaboration surface for Contracts. Commands remain Property-owned.
import { roomsApi } from './api/room-queries';

export type { RoomRead } from './api/room-contracts';

export const listRooms = roomsApi.list;
