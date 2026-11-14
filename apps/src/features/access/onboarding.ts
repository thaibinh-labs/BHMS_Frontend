import { accessApi } from './api/access';
import { accessKeys } from './api/access-keys';

// Narrow onboarding surface: scoped role reads and existing access controls only.
export const getOnboardingRoles = accessApi.roles;
/** Onboarding shares the Access role cache for a Property. */
export const onboardingRolesKey = accessKeys.roles;
export { PermissionPicker } from './components/access-common';
export { PermissionDetails } from './components/permission-details';
export { PropertyPicker } from './components/property-picker';

export {
  canAssignRole,
  capabilityLabel,
  localCapabilityMetadata,
  moduleLabels,
} from './lib/access-policy';

export { AssignmentPermissions } from './components/assignment-permissions';
