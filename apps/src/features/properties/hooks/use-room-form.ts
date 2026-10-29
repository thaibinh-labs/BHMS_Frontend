import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';

import { notify } from '@/components/ui/notifications';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { buildingsApi } from '../api/building-queries';
import { floorsApi } from '../api/floor-queries';
import { getProperty } from '../api/properties';
import {
  roomCreateSchema,
  roomUpdateSchema,
  roomLifecycleSchema,
  type RoomRead,
} from '../api/room-contracts';
import { roomsApi } from '../api/room-queries';
import {
  propertyReturnHref,
  roomHref,
  roomsHref,
} from '../lib/property-navigation';

import { useHierarchyDraft } from './use-hierarchy-draft';
import { usePropertyCommand } from './use-property-command';
import { useRoomLocations } from './use-room-locations';
export type RoomFormProps = {
  propertyId: string;
  initial?: RoomRead;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  returnTo?: string;
  initialLocation?: { buildingId?: string; floorId?: string };
  restoreFocus?: () => void;
};
export const useRoomForm = ({
  propertyId,
  initial,
  mode,
  close,
  returnTo,
  initialLocation,
}: RoomFormProps) => {
  const location = useLocation();
  const back =
    returnTo ??
    propertyReturnHref(location.search, roomsHref(propertyId), propertyId);
  const context = usePropertyContext();
  const { actor } = useSession();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = usePropertyCommand(false, { propertyId }, true);
  const [committed, setCommitted] = React.useState(false);
  const [finishing, setFinishing] = React.useState(false);
  const inFlight = React.useRef(false);
  const toValues = (item?: RoomRead) => ({
    code: item?.code ?? '',
    typeLabel: item?.typeLabel ?? '',
    area: item?.area ?? '',
    currentRentalAmount: item?.currentRentalAmount ?? '',
    capacity: item?.capacity.toString() ?? '',
    buildingId: item?.buildingId ?? initialLocation?.buildingId ?? '',
    floorId: item?.floorId ?? initialLocation?.floorId ?? '',
    status:
      item?.status === 'inactive'
        ? ('inactive' as const)
        : ('available' as const),
  });
  const {
    snapshot,
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    dirty,
    acceptCommitted,
  } = useHierarchyDraft({
    initial,
    toValues,
    project: (value) => ({
      ...value,
      code: value.code.trim(),
      typeLabel: value.typeLabel.trim(),
    }),
  });
  const { buildings, floors } = useRoomLocations(
    propertyId,
    values.buildingId,
    { buildings: mode !== 'lifecycle', floors: mode !== 'lifecycle' },
  );
  const busy = command.busy || command.isRecovering || finishing;
  useDirtyForm(dirty, busy);
  const latest = snapshot
    ? command.client.getQueryData<RoomRead>(
        hierarchyKeys.room(actor, propertyId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? 'Tạo phòng'
      : mode === 'edit'
        ? 'Chỉnh sửa phòng'
        : snapshot?.status === 'available'
          ? 'Ngưng hoạt động phòng'
          : 'Kích hoạt lại phòng';
  const leave = () => {
    if (busy) return;
    if (close) close();
    else if (guard) guard.requestAction(() => navigate(back));
    else navigate(back);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      busy ||
      inFlight.current ||
      command.blocked ||
      stale ||
      created ||
      committed ||
      !context.can('property.manage') ||
      (mode === 'edit' && !changes.changed)
    )
      return;
    if (
      mode === 'lifecycle' &&
      snapshot?.status !== 'available' &&
      snapshot?.status !== 'inactive'
    )
      return;
    const detail = {
      typeLabel: values.typeLabel,
      area: values.area.trim() || null,
      currentRentalAmount: values.currentRentalAmount.trim(),
      capacity: values.capacity.trim(),
      buildingId: values.buildingId || null,
      floorId: values.floorId || null,
    };
    const input =
      mode === 'create'
        ? command.validate(roomCreateSchema, {
            ...detail,
            code: values.code,
            status: values.status,
          })
        : mode === 'edit'
          ? command.validate(roomUpdateSchema, {
              ...detail,
              version: snapshot!.version,
            })
          : command.validate(roomLifecycleSchema, {
              reason,
              version: snapshot!.version,
            });
    if (!input) return;
    if (mode === 'lifecycle' && !confirmed) {
      command.setErrors({
        confirmation: 'Xác nhận thao tác trước khi tiếp tục.',
      });
      return;
    }
    inFlight.current = true;
    const result = await command.run(async () => {
      const parent = await getProperty(propertyId);
      const needActive =
        mode !== 'lifecycle' || snapshot?.status === 'inactive';
      const buildingId =
        mode === 'lifecycle' ? snapshot?.buildingId : detail.buildingId;
      const floorId = mode === 'lifecycle' ? snapshot?.floorId : detail.floorId;
      if (needActive) {
        const building = buildingId
          ? await buildingsApi.detail(propertyId, buildingId)
          : null;
        const floor =
          buildingId && floorId
            ? await floorsApi.detail(propertyId, buildingId, floorId)
            : null;
        if (
          parent.status !== 'active' ||
          (building && building.status !== 'active') ||
          (floor && floor.status !== 'active')
        )
          throw {
            kind: 'lifecycle-conflict',
            status: 409,
            title: 'Khu trọ và vị trí phải đang hoạt động.',
            fieldErrors: {},
          };
      }
      if (mode === 'create')
        return roomsApi.create(propertyId, roomCreateSchema.parse(input));
      if (mode === 'edit')
        return roomsApi.update(
          propertyId,
          snapshot!.id,
          roomUpdateSchema.parse(input),
        );
      return snapshot!.status === 'available'
        ? roomsApi.deactivate(
            propertyId,
            snapshot!.id,
            roomLifecycleSchema.parse(input),
          )
        : roomsApi.reactivate(
            propertyId,
            snapshot!.id,
            roomLifecycleSchema.parse(input),
          );
    });
    if (!result) {
      inFlight.current = false;
      return;
    }
    setCommitted(true);
    setFinishing(true);
    const read = await roomsApi.detail(propertyId, result.id).catch(() => null);
    if (!read) {
      await command.client.invalidateQueries({
        queryKey: hierarchyKeys.room(actor, propertyId, result.id),
      });
      notify({
        type: 'warning',
        title: 'Đã lưu thay đổi.',
        message: 'Không thể tải lại phòng. Hãy tải lại trước khi tiếp tục.',
        actorId: actor?.id,
        resource: 'properties:command',
      });
      setFinishing(false);
      inFlight.current = false;
      return;
    }
    command.client.setQueryData(
      hierarchyKeys.room(actor, propertyId, result.id),
      read,
    );
    acceptCommitted(read, mode === 'create');
    const refreshed = await command.finish();
    await command.client.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === 'actor' &&
        query.queryKey[1] === actor?.id &&
        query.queryKey[3] === 'audit' &&
        query.queryKey[4] === propertyId &&
        query.queryKey[5] === 'events',
    });
    setFinishing(false);
    inFlight.current = false;
    if (refreshed) {
      if (mode === 'create') {
        const go = () => {
          close?.();
          navigate(roomHref(propertyId, result.id, back));
        };
        if (guard) guard.approved(go);
        else go();
      } else close?.();
    }
  };

  return {
    context,
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    busy,
    stale,
    title,
    leave,
    submit,
    command,
    committed,
    snapshot,
    buildings,
    floors,
  };
};
