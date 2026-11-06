import type { UserAccess, UserAccessWrite } from '../api/access-contracts';

export type PanelProps = {
  active?: boolean;
  targetRevision?: string;
  siblingBusy?: boolean;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onCommitted?: (next: UserAccess) => void;
};

export const projectUserAccess = (value: UserAccessWrite) => ({
  isGlobalOwner: value.isGlobalOwner,
  assignments: value.isGlobalOwner
    ? []
    : value.assignments
        .map((item) => ({
          propertyId: item.propertyId,
          roleId: item.roleId,
          extraCapabilities: [...new Set(item.extraCapabilities)].sort(),
        }))
        .sort((a, b) => a.propertyId.localeCompare(b.propertyId)),
});
