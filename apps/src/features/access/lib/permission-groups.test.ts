import { localCapabilityMetadata } from './access-policy';
import {
  permissionGroups,
  permissionGroupLabel,
  permissionModuleLabel,
  permissionsInGroup,
} from './permission-groups';

test('configured groups keep their order and unknown modules remain visible with fallback labels', () => {
  const unknown = {
    key: 'future.read',
    module: 'future',
    action: 'read',
    propertyEligible: true,
  };
  const metadata = [unknown, ...localCapabilityMetadata.slice().reverse()];
  expect(permissionGroups(metadata)).toEqual([
    'operations',
    'finance',
    'administration',
    'future',
  ]);
  expect(permissionsInGroup(metadata, 'future')).toEqual([unknown]);
  expect(permissionGroupLabel('future')).toBe('future');
  expect(permissionModuleLabel('future')).toBe('future');
  expect(permissionGroupLabel('operations')).toBe('Khu trọ và cư dân');
  expect(metadata[0]).toBe(unknown);
});
