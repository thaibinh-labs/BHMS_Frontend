import type { CurrentActor } from '@/lib/session/session-contract';

// Read-only collaboration surface for Access. Commands remain Property-owned.
export { getProperties, getProperty } from './api/properties';

/** Creating or changing a Property's lifecycle needs global Property access and property.create. */
export const canCreateProperty = (
  actor: CurrentActor | null | undefined,
): boolean =>
  Boolean(
    actor?.isActive &&
      actor.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );

export { propertyKeys } from './api/property-keys';
