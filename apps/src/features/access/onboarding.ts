import { accessApi } from './api/access';

// Narrow onboarding surface: scoped role reads and existing access controls only.
export const getOnboardingRoles = accessApi.roles;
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
