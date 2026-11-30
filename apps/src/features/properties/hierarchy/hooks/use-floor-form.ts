import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { buildingsApi } from '@/features/properties/api/building-queries';
import { floorsApi } from '@/features/properties/api/floor-queries';
import {
  floorCreateSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  type Floor,
} from '@/features/properties/api/hierarchy-contracts';
import { getProperty } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import {
  buildingHref,
  floorHref,
} from '@/features/properties/navigation/property-links';
import { hierarchyParentReturnHref } from '@/features/properties/navigation/property-return';
import { useHierarchyDraft } from '@/features/properties/shared/hooks/use-hierarchy-draft';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

export const useFloorForm = ({
  propertyId,
  buildingId,
  initial,
  mode,
  close,
  onCreated,
}: {
  propertyId: string;
  buildingId: string;
  initial?: Floor;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  onCreated?: (item: Floor) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();

  const client = useQueryClient();

  const command = usePropertyCommand({
    authority: 'property-manage',
    scope: { propertyId, buildingId },
  });
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();

  const parentQuery = useQuery({
    queryKey: propertyKeys.building(actor, propertyId, buildingId),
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
        propertyKeys.floor(actor, propertyId, buildingId, snapshot.id),
      )?.status !== 'error') &&
    !parentQuery.isError &&
    Boolean(parentQuery.data) &&
    (!needsActive ||
      (context.property?.status === 'active' &&
        parentQuery.data?.status === 'active'));
  const latest = snapshot
    ? client.getQueryData<Floor>(
        propertyKeys.floor(actor, propertyId, buildingId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? t('common:createFloor')
      : mode === 'edit'
        ? t('properties:editFloor')
        : snapshot?.status === 'active'
          ? t('common:deactivateFloor')
          : t('common:reactivateFloor');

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
        confirmation: t('properties:confirmTheActionBeforeContinuing'),
      });

      return;
    }

    const result = await command.run(async () => {
      const parent = await getProperty(propertyId);
      client.setQueryData(propertyKeys.property(actor, propertyId), parent);
      const building = await buildingsApi.detail(propertyId, buildingId);
      client.setQueryData(
        propertyKeys.building(actor, propertyId, buildingId),
        building,
      );
      if (
        needsActive &&
        (parent.status !== 'active' || building.status !== 'active')
      )
        throw {
          kind: 'lifecycle-conflict',
          status: 409,
          title: t('properties:thePropertyAndBuildingMustBeActive'),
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
          : floorsApi.setStatus(
              propertyId,
              buildingId,
              snapshot!.id,
              snapshot!.status !== 'active',
              hierarchyLifecycleSchema.parse(input),
            );
    });
    if (!result) return;
    client.setQueryData(
      propertyKeys.floor(actor, propertyId, buildingId, result.id),
      result,
    );
    acceptCommitted(result, mode === 'create');

    if (await command.finish()) {
      if (mode === 'create') onCreated?.(result);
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

  const recoverCreated = async () => {
    if (!created || busy) return;
    setLoading(true);

    try {
      const read = await floorsApi.detail(propertyId, buildingId, created.id);
      client.setQueryData(
        propertyKeys.floor(actor, propertyId, buildingId, created.id),
        read,
      );

      if (await command.finish()) {
        onCreated?.(read);
        close?.();
      }
    } catch (cause) {
      command.fail(cause);
    } finally {
      setLoading(false);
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
    parentQuery,
    retryParent,
    context,
    recoverCreated,
  };
};
