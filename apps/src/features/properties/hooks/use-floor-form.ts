import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { buildingsApi } from '../api/building-queries';
import { floorsApi } from '../api/floor-queries';
import {
  floorCreateSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  type Floor,
} from '../api/hierarchy-contracts';
import { getProperty } from '../api/properties';
import {
  buildingHref,
  floorHref,
  hierarchyParentReturnHref,
} from '../lib/property-navigation';

import { useHierarchyDraft } from './use-hierarchy-draft';
import { useHierarchyRecovery } from './use-hierarchy-recovery';
import { usePropertyCommand } from './use-property-command';

export const useFloorForm = ({
  propertyId,
  buildingId,
  initial,
  mode,
  close,
}: {
  propertyId: string;
  buildingId: string;
  initial?: Floor;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const client = useQueryClient();
  const command = usePropertyCommand(false, { propertyId, buildingId });
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const parentQuery = useQuery({
    queryKey: hierarchyKeys.building(actor, propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: context.can('property.read'),
  });
  const toValues = (item?: Floor) => ({
    code: item?.code ?? '',
    name: item?.name ?? '',
    displayOrder: item?.displayOrder?.toString() ?? '',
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
    loading,
    setLoading,
    changes,
    dirty,
    resetLifecycle,
    acceptReload,
    acceptCommitted,
  } = useHierarchyDraft({
    initial,
    toValues: toValues,
    project: (value) => {
      const order = floorCreateSchema.shape.displayOrder.safeParse(
        value.displayOrder.trim() || null,
      );
      return {
        code: value.code.trim(),
        name: value.name.trim(),
        displayOrder: order.success ? order.data : value.displayOrder.trim(),
      };
    },
  });
  const busy = command.busy || command.isRecovering || loading;
  useDirtyForm(dirty, busy);
  const recover = useHierarchyRecovery(command, close);
  const back = hierarchyParentReturnHref(
    location.search,
    buildingHref(propertyId, buildingId),
    propertyId,
  );
  const needsActive = mode !== 'lifecycle' || snapshot?.status === 'inactive';
  const allowed =
    context.can('property.manage') &&
    (!snapshot ||
      client.getQueryState(
        hierarchyKeys.floor(actor, propertyId, buildingId, snapshot.id),
      )?.status !== 'error') &&
    !parentQuery.isError &&
    Boolean(parentQuery.data) &&
    (!needsActive ||
      (context.property?.status === 'active' &&
        parentQuery.data?.status === 'active'));
  const latest = snapshot
    ? client.getQueryData<Floor>(
        hierarchyKeys.floor(actor, propertyId, buildingId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? 'Tạo tầng'
      : mode === 'edit'
        ? 'Chỉnh sửa tầng'
        : snapshot?.status === 'active'
          ? 'Ngưng hoạt động tầng'
          : 'Kích hoạt lại tầng';
  const leave = (path?: string) => {
    const action = () => {
      close?.();
      if (path) navigate(path);
    };
    if (busy) return;
    if (close && !path && mode !== 'lifecycle') {
      action();
      return;
    }
    if (guard)
      guard.requestAction(action, { afterDialogClose: Boolean(close) });
    else action();
  };
  const reload = () => {
    const action = async () => {
      setLoading(true);
      try {
        const parent = await getProperty(propertyId);
        client.setQueryData(hierarchyKeys.property(actor, propertyId), parent);
        const building = await buildingsApi.detail(propertyId, buildingId);
        client.setQueryData(
          hierarchyKeys.building(actor, propertyId, buildingId),
          building,
        );
        await context.revalidate();
        if (snapshot) {
          const next = await floorsApi.detail(
            propertyId,
            buildingId,
            snapshot.id,
          );
          client.setQueryData(
            hierarchyKeys.floor(actor, propertyId, buildingId, next.id),
            next,
          );
          acceptReload(next);
        } else resetLifecycle();
        command.setError(null);
        command.setErrors({});
      } catch (cause) {
        command.fail(cause);
      } finally {
        setLoading(false);
      }
    };
    if (guard && dirty) guard.requestAction(() => void action());
    else void action();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      busy ||
      command.blocked ||
      !allowed ||
      stale ||
      created ||
      (mode === 'edit' && !changes.changed)
    )
      return;
    const input =
      mode === 'create'
        ? command.validate(floorCreateSchema, {
            ...values,
            displayOrder: values.displayOrder.trim() || null,
          })
        : mode === 'edit'
          ? command.validate(floorUpdateSchema, {
              name: values.name,
              displayOrder: values.displayOrder.trim() || null,
              version: snapshot!.version,
            })
          : command.validate(hierarchyLifecycleSchema, {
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
    const result = await command.run(async () => {
      const parent = await getProperty(propertyId);
      client.setQueryData(hierarchyKeys.property(actor, propertyId), parent);
      const building = await buildingsApi.detail(propertyId, buildingId);
      client.setQueryData(
        hierarchyKeys.building(actor, propertyId, buildingId),
        building,
      );
      if (
        needsActive &&
        (parent.status !== 'active' || building.status !== 'active')
      )
        throw {
          kind: 'lifecycle-conflict',
          status: 409,
          title: 'Khu trọ và tòa nhà phải đang hoạt động.',
          fieldErrors: {},
        };
      return mode === 'create'
        ? floorsApi.create(
            propertyId,
            buildingId,
            floorCreateSchema.parse(input),
          )
        : mode === 'edit'
          ? floorsApi.update(
              propertyId,
              buildingId,
              snapshot!.id,
              floorUpdateSchema.parse(input),
            )
          : floorsApi.lifecycle(
              propertyId,
              buildingId,
              snapshot!,
              hierarchyLifecycleSchema.parse(input),
            );
    });
    if (!result) return;
    client.setQueryData(
      hierarchyKeys.floor(actor, propertyId, buildingId, result.id),
      result,
    );
    acceptCommitted(result, mode === 'create');
    if (await command.finish()) {
      if (mode === 'create' && !close) {
        const action = () =>
          navigate(floorHref(propertyId, buildingId, result.id, back));
        if (guard) guard.approved(action);
        else action();
      } else close?.();
    }
  };
  const retryParent = async () => {
    if (busy) return;
    setLoading(true);
    try {
      await parentQuery.refetch();
    } finally {
      setLoading(false);
    }
  };
  const inspectStructure = () =>
    leave(snapshot ? floorHref(propertyId, buildingId, snapshot.id) : back);
  const openCreated = () => {
    if (created) leave(floorHref(propertyId, buildingId, created.id, back));
  };
  const cancel = () => leave(close ? undefined : back);
  return {
    inspectStructure,
    openCreated,
    cancel,
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    busy,
    allowed,
    stale,
    title,
    leave,
    reload,
    recover,
    command,
    submit,
    parentQuery,
    retryParent,
    context,
  };
};
