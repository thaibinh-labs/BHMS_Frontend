// @vitest-environment node
import { apiRoutes as routes } from '@/lib/api-routes';
import {
  describeOpenApiContract,
  withStatus,
} from '@/testing/openapi-contract';

import {
  roomCreateSchema,
  roomLifecycleSchema,
  roomMutationSchema,
  roomPageSchema,
  roomReadSchema,
  roomUpdateSchema,
} from './room-contracts';

const property = '{propertyId}',
  room = '{roomId}';

describeOpenApiContract('rooms', {
  operations: [
    ['get', routes.rooms.collection(property), '200'],
    ['post', routes.rooms.collection(property), '201'],
    ['get', routes.rooms.detail(property, room), '200'],
    ['put', routes.rooms.detail(property, room), '200'],
    ['put', routes.rooms.status(property, room), '200'],
  ],
  requests: [
    ['CreateRoomRequest', roomCreateSchema],
    ['UpdateRoomRequest', roomUpdateSchema],
    ['RoomStatusRequest', withStatus(roomLifecycleSchema)],
  ],
  responses: [
    ['PageResponseOfRoomReadResponse', roomPageSchema],
    ['RoomReadResponse', roomReadSchema],
    ['RoomResponse', roomMutationSchema],
  ],
});
