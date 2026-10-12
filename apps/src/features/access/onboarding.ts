import { accessApi } from './api/access';

// Narrow onboarding surface: scoped role reads and existing access controls only.
export const getOnboardingRoles = accessApi.roles;
export { PermissionPicker } from './components/access-common';
export { PropertyPicker } from './components/property-picker';
export { localCapabilityMetadata } from './lib/access-policy';
