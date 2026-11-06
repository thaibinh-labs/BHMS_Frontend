import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { Capability } from '../api/access-contracts';

import {
  capabilityGroup,
  moduleLabels,
  permissionGroupLabels,
  permissionGroupModules,
} from './access-policy';

export const permissionGroups = (metadata: readonly Capability[]) => {
  const modules = [...new Set(metadata.map((item) => item.module))];
  const configured = Object.keys(permissionGroupModules).filter((group) =>
    modules.some((module) => capabilityGroup(module) === group),
  );

  return [
    ...configured,
    ...modules.filter(
      (module) => !configured.includes(capabilityGroup(module)),
    ),
  ];
};

export const permissionGroupLabel = (group: string, t: Translate = translate) =>
  permissionGroupLabels(t)[group] ?? moduleLabels(t)[group] ?? group;

export const permissionModuleLabel = (
  module: string,
  t: Translate = translate,
) => moduleLabels(t)[module] ?? module;

export const permissionsInGroup = (
  metadata: readonly Capability[],
  group: string,
) => metadata.filter((item) => capabilityGroup(item.module) === group);
