import { useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { buildingsApi } from '../api/building-queries';
import {
  buildingCreateSchema,
  buildingUpdateSchema,
  hierarchyLifecycleSchema,
  type Building,
} from '../api/hierarchy-contracts';
import { getProperty } from '../api/properties';
import {
  buildingHref,
  hierarchyParentReturnHref,
  propertyHref,
} from '../lib/property-navigation';

import { useHierarchyDraft } from './use-hierarchy-draft';
import { useHierarchyRecovery } from './use-hierarchy-recovery';
import { usePropertyCommand } from './use-property-command';

export const useBuildingForm = ({
  propertyId,
  initial,
  mode,
  close,
}: {
  propertyId: string;
  initial?: Building;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const client = useQueryClient();
  const command = usePropertyCommand(false, { propertyId });
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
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
    toValues: (item?: Building) => ({
      code: item?.code ?? '',
      name: item?.name ?? '',
    }),
    project: (value) => ({ code: value.code.trim(), name: value.name.trim() }),
  });
  const busy = command.busy || command.isRecovering || loading;
  useDirtyForm(dirty, busy);
  const recover = useHierarchyRecovery(command, close);
  const back = hierarchyParentReturnHref(
    location.search,
    propertyHref(propertyId),
    propertyId,
  );
  const needsActive = mode !== 'lifecycle' || snapshot?.status === 'inactive';
  const allowed =
    context.can('property.manage') &&
    (!snapshot ||
      client.getQueryState(
        hierarchyKeys.building(actor, propertyId, snapshot.id),
      )?.status !== 'error') &&
    (!needsActive || context.property?.status === 'active');
  const latest = snapshot
    ? client.getQueryData<Building>(
        hierarchyKeys.building(actor, propertyId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? 'Tạo tòa nhà'
      : mode === 'edit'
        ? 'Chỉnh sửa tòa nhà'
        : snapshot?.status === 'active'
          ? 'Ngưng hoạt động tòa nhà'
          : 'Kích hoạt lại tòa nhà';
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
        await context.revalidate();
        if (snapshot) {
          const next = await buildingsApi.detail(propertyId, snapshot.id);
          client.setQueryData(
            hierarchyKeys.building(actor, propertyId, next.id),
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
        ? command.validate(buildingCreateSchema, values)
        : mode === 'edit'
          ? command.validate(buildingUpdateSchema, {
              name: values.name,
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
      if (needsActive && parent.status !== 'active')
        throw {
          kind: 'lifecycle-conflict',
          status: 409,
          title: 'Khu trọ phải đang hoạt động.',
          fieldErrors: {},
        };
      return mode === 'create'
        ? buildingsApi.create(propertyId, buildingCreateSchema.parse(input))
        : mode === 'edit'
          ? buildingsApi.update(
              propertyId,
              snapshot!.id,
              buildingUpdateSchema.parse(input),
            )
          : buildingsApi.lifecycle(
              propertyId,
              snapshot!,
              hierarchyLifecycleSchema.parse(input),
            );
    });
    if (!result) return;
    client.setQueryData(
      hierarchyKeys.building(actor, propertyId, result.id),
      result,
    );
    acceptCommitted(result, mode === 'create');
    if (await command.finish()) {
      if (mode === 'create' && !close) {
        const action = () =>
          navigate(buildingHref(propertyId, result.id, back));
        if (guard) guard.approved(action);
        else action();
      } else close?.();
    }
  };
  const inspectStructure = () =>
    leave(snapshot ? buildingHref(propertyId, snapshot.id) : back);
  const openCreated = () => {
    if (created) leave(buildingHref(propertyId, created.id, back));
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
  };
};
