import type { RoomRead } from '@/features/properties/api/room-contracts';

export type RoomFormProps = {
  propertyId: string;
  initial?: RoomRead;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  returnTo?: string;
  initialLocation?: { buildingId?: string; floorId?: string };
  restoreFocus?: () => void;
  afterCreate?: 'detail' | 'workspace';
  onCreated?: (room: RoomRead) => void;
  allowCreateAnother?: boolean;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onNestedCreateChange?: (open: boolean) => void;
};
