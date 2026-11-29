import { useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { buildingsApi } from '@/features/properties/api/building-queries';
import {
  buildingCreateSchema,
  buildingUpdateSchema,
  hierarchyLifecycleSchema,
  type Building,
} from '@/features/properties/api/hierarchy-contracts';
import { getProperty } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import {
  buildingHref,
  propertyHref,
} from '@/features/properties/navigation/property-links';
import { hierarchyParentReturnHref } from '@/features/properties/navigation/property-return';
import { useHierarchyDraft } from '@/features/properties/shared/hooks/use-hierarchy-draft';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

export const useBuildingForm = ({
  propertyId,
  initial,
  mode,
  close,
  onCreated,
}: {
  propertyId: string;
  initial?: Building;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  onCreated?: (item: Building) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();

  const client = useQueryClient();

  const command = usePropertyCommand({
    authority: 'property-manage',
    scope: { propertyId },
  });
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
    changes,
    dirty,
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
        propertyKeys.building(actor, propertyId, snapshot.id),
      )?.status !== 'error') &&
    (!needsActive || context.property?.status === 'active');
  const latest = snapshot
    ? client.getQueryData<Building>(
        propertyKeys.building(actor, propertyId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? t('common:createBuilding')
      : mode === 'edit'
        ? t('properties:editBuilding')
        : snapshot?.status === 'active'
          ? t('common:deactivateBuilding')
          : t('common:reactivateBuilding');

  const leave = (path?: string) => {
    const action = () => {
      close?.();
      if (path) navigate(path);
    };

    if (busy) return;

    if (close && !path) {
      action();

      return;
    }

    if (guard)
      guard.requestAction(action, { afterDialogClose: Boolean(close) });
    else action();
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
        confirmation: t('properties:confirmTheActionBeforeContinuing'),
      });

      return;
    }

    const result = await command.run(async () => {
      const parent = await getProperty(propertyId);
      client.setQueryData(propertyKeys.property(actor, propertyId), parent);
      if (needsActive && parent.status !== 'active')
        throw {
          kind: 'lifecycle-conflict',
          status: 409,
          title: t('properties:thePropertyMustBeActive'),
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
          : buildingsApi.setStatus(
              propertyId,
              snapshot!.id,
              snapshot!.status !== 'active',
              hierarchyLifecycleSchema.parse(input),
            );
    });
    if (!result) return;
    client.setQueryData(
      propertyKeys.building(actor, propertyId, result.id),
      result,
    );
    acceptCommitted(result, mode === 'create');

    if (await command.finish()) {
      if (mode === 'create') onCreated?.(result);
      if (mode === 'create' && !close) {
        const action = () =>
          navigate(buildingHref(propertyId, result.id, back));
        if (guard) guard.approved(action);
        else action();
      } else close?.();
    }
  };

  const cancel = () => leave(close ? undefined : back);

  return {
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
    command,
    submit,
  };
};
