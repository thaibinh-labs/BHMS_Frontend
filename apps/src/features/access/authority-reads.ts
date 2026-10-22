// Application-facing Property authority read; Access owns this response contract.
import { accessApi } from './api/access';

export const getPropertyAccess = accessApi.propertyAuthority;
export type { PropertyAccess } from './api/access-contracts';
