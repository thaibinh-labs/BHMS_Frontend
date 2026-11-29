import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

/** Presentation only. Exact wire codes and recorded evidence remain unchanged. */
export const auditMessages = (
  t: Translate = translate,
): Record<string, Readonly<Record<string, string>>> => ({
  actions: {
    'room.create': t('common:createRoom'),
    'room.update': t('audit:updateRoom'),
    'room.status.set': t('audit:setRoomStatus'),
    'access.user.replace': t('audit:replaceUserAccess'),
    'identity.user.create': t('common:createUser'),
    'identity.user.profile.update': t('audit:updateUserProfile'),
    'identity.user.password.reset': t('audit:resetUserPassword'),
    'identity.user.password.change': t('common:changePassword'),
    'identity.bootstrap_owner': t('audit:bootstrapSystemOwner'),
    'identity.user.status.set': t('audit:changeUserStatus'),
    'property.create': t('common:createProperty'),
    'property.update': t('audit:updateProperty'),
    'property.status.set': t('audit:setPropertyStatus'),
    'building.create': t('common:createBuilding'),
    'building.update': t('audit:updateBuilding'),
    'building.status.set': t('audit:setBuildingStatus'),
    'floor.create': t('common:createFloor'),
    'floor.update': t('audit:updateFloor'),
    'floor.status.set': t('audit:setFloorStatus'),
  },
  resourceTypes: {
    User: t('common:users'),
    Property: t('common:property'),
    Building: t('common:building'),
    Floor: t('common:floor'),
    Room: t('common:rooms'),
  },
  outcomes: { Succeeded: t('audit:succeeded'), Denied: t('audit:denied') },
  actorKinds: { User: t('common:users'), System: t('audit:system') },
});

type ChangeMessage = {
  label: string;
  values?: Readonly<Record<string, string>>;
};

const code = (t: Translate = translate) => ({ label: t('common:code') });

const name = (t: Translate = translate) => ({ label: t('common:name') });

const status = (t: Translate = translate) => ({
  label: t('common:status'),
  values: { active: t('audit:active'), inactive: t('common:inactive') },
});

const roomStatus = (t: Translate = translate) => ({
  label: t('common:status'),
  values: {
    available: t('common:availableToRent'),
    pending_move_in: t('common:pendingMoveIn'),
    occupied: t('common:occupied'),
    inactive: t('common:inactive'),
  },
});

const presence = (t: Translate = translate) => ({
  set: t('audit:recorded'),
  unset: t('audit:noContent'),
});

const isActive = (t: Translate = translate) => ({
  label: t('audit:activeStatus'),
  values: { True: t('audit:active'), False: t('common:inactive') },
});

const isGlobalOwner = (t: Translate = translate) => ({
  label: t('common:systemOwner'),
  values: { True: t('audit:yes'), False: t('audit:no') },
});

const assignments = (t: Translate = translate) => ({
  label: t('audit:accessAssignments'),
});

/** Only documented action/resource/field combinations receive value translations. */
export const auditChangeMessages = (
  t: Translate = translate,
): Readonly<
  Record<
    string,
    {
      resourceType: string;
      fields: Record<string, ChangeMessage>;
    }
  >
> => ({
  'property.create': {
    resourceType: 'Property',
    fields: { Code: code(t), Status: status(t) },
  },
  'property.update': {
    resourceType: 'Property',
    fields: {
      Name: name(t),
      Address: { label: t('common:address'), values: presence(t) },
      Description: { label: t('common:description'), values: presence(t) },
    },
  },
  'property.status.set': {
    resourceType: 'Property',
    fields: { Status: status(t) },
  },
  'building.create': {
    resourceType: 'Building',
    fields: { Code: code(t), Status: status(t) },
  },
  'building.update': { resourceType: 'Building', fields: { Name: name(t) } },
  'building.status.set': {
    resourceType: 'Building',
    fields: { Status: status(t) },
  },
  'floor.create': {
    resourceType: 'Floor',
    fields: { Code: code(t), Status: status(t) },
  },
  'floor.update': {
    resourceType: 'Floor',
    fields: {
      Name: name(t),
      DisplayOrder: { label: t('common:displayOrder') },
    },
  },
  'floor.status.set': { resourceType: 'Floor', fields: { Status: status(t) } },
  'room.create': {
    resourceType: 'Room',
    fields: { Code: code(t), Status: roomStatus(t) },
  },
  'room.update': {
    resourceType: 'Room',
    fields: {
      TypeLabel: { label: t('common:roomType') },
      Area: { label: t('common:area') },
      CurrentRentalAmount: { label: t('audit:currentRent') },
      Capacity: { label: t('common:capacity') },
      BuildingId: { label: t('audit:buildingID') },
      FloorId: { label: t('audit:floorID') },
    },
  },
  'room.status.set': {
    resourceType: 'Room',
    fields: { Status: roomStatus(t) },
  },
  'identity.bootstrap_owner': {
    resourceType: 'User',
    fields: { IsActive: isActive(t), Role: { label: t('common:role') } },
  },
  'identity.user.create': {
    resourceType: 'User',
    fields: {
      IsActive: isActive(t),
      IsGlobalOwner: isGlobalOwner(t),
      Profile: {
        label: t('audit:profile'),
        values: { Created: t('audit:createdSummary') },
      },
      Assignments: assignments(t),
    },
  },
  'identity.user.profile.update': {
    resourceType: 'User',
    fields: {
      DisplayName: {
        label: t('common:displayName'),
        values: { Changed: t('audit:changedSummary') },
      },
    },
  },
  'identity.user.status.set': {
    resourceType: 'User',
    fields: { IsActive: isActive(t) },
  },
  'access.user.replace': {
    resourceType: 'User',
    fields: { IsGlobalOwner: isGlobalOwner(t), Assignments: assignments(t) },
  },
});
