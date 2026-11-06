import type { useStructureSearch } from './hooks/use-structure-search';

export type Search = ReturnType<typeof useStructureSearch>;
export type Create =
  | { kind: 'building' }
  | { kind: 'floor'; buildingId: string }
  | { kind: 'room'; buildingId?: string; floorId?: string };
