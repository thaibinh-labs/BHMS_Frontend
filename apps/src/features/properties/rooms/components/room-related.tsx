import { createContext, useContext, type ReactNode } from 'react';

/** Records other modules keep about a Room, such as its Contracts and Meters. The app supplies them. */
export type RoomRelated = (room: {
  propertyId: string;
  roomId: string;
  roomCode: string;
}) => ReactNode;

const RoomRelatedContext = createContext<RoomRelated>(() => null);

export const RoomRelatedProvider = RoomRelatedContext.Provider;

export const useRoomRelated = () => useContext(RoomRelatedContext);
