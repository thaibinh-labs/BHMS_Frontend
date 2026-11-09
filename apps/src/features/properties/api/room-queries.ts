import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  parseRoom,
  roomCreateSchema,
  roomIdentifierSchema,
  roomLifecycleSchema,
  roomListInputSchema,
  roomMutationSchema,
  roomPageSchema,
  roomReadSchema,
  roomUpdateSchema,
  type RoomCreate,
  type RoomLifecycle,
  type RoomListInput,
  type RoomUpdate,
} from './room-contracts';

export const roomsApi = {
  list: async (
    propertyId: string,
    input: RoomListInput,
    signal?: AbortSignal,
  ) => {
    const page = parseRoom(
      roomPageSchema,
      await api.get<unknown>(
        apiRoutes.rooms.collection(roomIdentifierSchema.parse(propertyId)),
        {
          params: roomListInputSchema.parse(input),
          signal,
          lossless: true,
        },
      ),
    );
    for (const item of page.items)
      parseRoom(roomReadSchema, item, { propertyId });

    return page;
  },
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseRoom(
      roomReadSchema,
      await api.get<unknown>(
        apiRoutes.rooms.detail(
          roomIdentifierSchema.parse(propertyId),
          roomIdentifierSchema.parse(id),
        ),
        {
          signal,
          lossless: true,
        },
      ),
      { id, propertyId },
    ),
  create: async (propertyId: string, input: RoomCreate) =>
    parseRoom(
      roomMutationSchema,
      await sendCreate(
        apiRoutes.rooms.collection(roomIdentifierSchema.parse(propertyId)),
        roomCreateSchema.parse(input),
        { lossless: true },
      ),
      { propertyId },
    ),
  update: async (propertyId: string, id: string, input: RoomUpdate) =>
    parseRoom(
      roomMutationSchema,
      await api.put<unknown>(
        apiRoutes.rooms.detail(
          roomIdentifierSchema.parse(propertyId),
          roomIdentifierSchema.parse(id),
        ),
        roomUpdateSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  deactivate: async (propertyId: string, id: string, input: RoomLifecycle) =>
    parseRoom(
      roomMutationSchema,
      await api.post<unknown>(
        apiRoutes.rooms.deactivate(
          roomIdentifierSchema.parse(propertyId),
          roomIdentifierSchema.parse(id),
        ),
        roomLifecycleSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  reactivate: async (propertyId: string, id: string, input: RoomLifecycle) =>
    parseRoom(
      roomMutationSchema,
      await api.post<unknown>(
        apiRoutes.rooms.reactivate(
          roomIdentifierSchema.parse(propertyId),
          roomIdentifierSchema.parse(id),
        ),
        roomLifecycleSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
};
