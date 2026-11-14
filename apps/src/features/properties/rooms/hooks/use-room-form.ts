import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';

import { propertyKeys } from '@/features/properties/api/property-keys';
import {
  roomCreateSchema,
  roomLifecycleSchema,
  roomUpdateSchema,
  type RoomRead,
} from '@/features/properties/api/room-contracts';
import {
  roomHref,
  roomsHref,
} from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { projectRoomNumbers } from '@/features/properties/rooms/lib/room-validation';
import { useHierarchyDraft } from '@/features/properties/shared/hooks/use-hierarchy-draft';
import { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { roomDraftValues } from '../lib/room-draft';
import { writeRoom } from '../lib/room-write';

import type { RoomFormProps } from './room-form-props';
import type { RoomSubmission } from './room-submission';
import { synchronizeRoom } from './synchronize-room';
import { useRoomCommand } from './use-room-command';

export type { RoomFormProps } from './room-form-props';

export const useRoomForm = ({
  propertyId,
  initial,
  mode,
  close,
  returnTo,
  initialLocation,
  afterCreate = 'detail',
  onCreated,
  allowCreateAnother = false,
  onBusyChange,
}: RoomFormProps) => {
  const t = useTranslate();
  const location = useLocation();

  const back =
    returnTo ??
    propertyReturnHref(location.search, roomsHref(propertyId), propertyId);

  const context = usePropertyContext();
  const { actor } = useSession();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = useRoomCommand(propertyId);

  const [submission, setSubmission] = React.useState<RoomSubmission>({
    phase: 'draft',
  });

  const committed =
    submission.phase !== 'draft' && submission.phase !== 'submitting';
  const savedId = 'id' in submission ? submission.id : undefined;
  const finishing = submission.phase === 'synchronizing';

  const inFlight = React.useRef(false);

  const identity = `${actor?.id}:${actor?.accessVersion}:${propertyId}:${context.property?.id}`;

  const currentIdentity = React.useRef(identity);

  currentIdentity.current = identity;

  const mounted = React.useRef(true);

  React.useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const current = () => mounted.current && currentIdentity.current === identity;

  const savedIdentity = React.useRef<string>();
  const completion = React.useRef<'close' | 'another'>('close');
  const completed = React.useRef<string>();
  const [lastCreated, setLastCreated] = React.useState<RoomRead>();
  const formRef = React.useRef<HTMLFormElement>(null);
  const focusNextDraft = React.useRef(false);

  const toValues = (item?: RoomRead) => roomDraftValues(initialLocation, item);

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
    resetDraft,
  } = useHierarchyDraft({
    initial,
    toValues,
    project: (value) => ({
      ...value,
      code: value.code.trim(),
      typeLabel: value.typeLabel.trim(),
      ...projectRoomNumbers(value),
    }),
  });
  const { buildings, floors, building } = useRoomLocations(
    propertyId,
    values.buildingId,
    {
      buildings: mode !== 'lifecycle' && values.locationMode === 'building',
      floors: mode !== 'lifecycle' && values.locationMode === 'building',
      floorId: values.floorId,
      activeOnly: true,
    },
  );

  const busy = command.busy || command.isRecovering || finishing;

  React.useLayoutEffect(() => {
    if (focusNextDraft.current && !busy && !committed) {
      focusNextDraft.current = false;
      formRef.current
        ?.querySelector<HTMLInputElement>('input[name="code"]')
        ?.focus();
    }
  }, [busy, committed, values.code]);

  React.useLayoutEffect(() => {
    onBusyChange?.(busy);

    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);

  useDirtyForm(dirty && !committed, busy);

  const latest = snapshot
    ? command.client.getQueryData<RoomRead>(
        propertyKeys.room(actor, propertyId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? t('common:createRoom')
      : mode === 'edit'
        ? t('properties:editRoom')
        : snapshot?.status === 'available'
          ? t('common:deactivateRoom')
          : t('common:reactivateRoom');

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
      buildingId:
        values.locationMode === 'independent'
          ? null
          : values.buildingId || null,
      floorId:
        values.locationMode === 'independent' ? null : values.floorId || null,
    };

    if (
      mode !== 'lifecycle' &&
      values.locationMode === 'building' &&
      (!values.buildingId || !values.floorId)
    ) {
      command.setErrors({
        ...(!values.buildingId
          ? { buildingId: t('properties:selectABuildingToContinue') }
          : {}),
        floorId: t(
          'properties:selectBothABuildingAndFloorOrChooseAnIndependent',
        ),
      });

      return;
    }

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
        confirmation: t('properties:confirmTheActionBeforeContinuing'),
      });

      return;
    }

    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    completion.current =
      mode === 'create' &&
      allowCreateAnother &&
      afterCreate === 'workspace' &&
      submitter instanceof HTMLButtonElement &&
      submitter.name === 'roomCompletion' &&
      submitter.value === 'another'
        ? 'another'
        : 'close';
    inFlight.current = true;
    setSubmission({ phase: 'submitting' });
    const result = await command.run(async () => {
      return writeRoom(
        { propertyId, mode, snapshot, detail, input, current },
        t,
      );
    });

    if (!result) {
      setSubmission({ phase: 'draft' });
      inFlight.current = false;

      return;
    }

    setSubmission({ phase: 'synchronizing', id: result.id, identity });
    savedIdentity.current = identity;
    await synchronize(result.id);
  };

  // Recovery performs reads and invalidation only; it can never replay the write.
  const synchronize = async (id: string) => {
    setSubmission({ phase: 'synchronizing', id, identity });
    const read = await synchronizeRoom(
      {
        propertyId,
        id,
        current,
        command,
        actor,
        accept: (value) => acceptCommitted(value, mode === 'create'),
      },
      t,
    );

    if (!read) {
      setSubmission({ phase: 'committed-recovery', id, identity });
      inFlight.current = false;

      return;
    }

    const refreshed = await command.finish();
    setSubmission({
      phase: refreshed ? 'complete' : 'committed-recovery',
      id,
      identity,
    });
    inFlight.current = false;

    if (refreshed && current()) {
      if (mode === 'create') {
        const go = () => {
          if (afterCreate === 'workspace') {
            if (completed.current !== id) {
              completed.current = id;
              onCreated?.(read);
            }

            if (completion.current === 'another') {
              setLastCreated(read);
              focusNextDraft.current = true;
              resetDraft({ ...toValues(read), code: '' });
              setSubmission({ phase: 'draft' });
              command.setErrors({});
              completion.current = 'close';
            } else close?.();
          } else {
            close?.();
            navigate(roomHref(propertyId, id, back));
          }
        };

        if (guard) guard.approved(go);
        else go();
      } else close?.();
    }
  };

  return {
    context,
    formRef,
    lastCreated,
    lastCreatedHref: lastCreated
      ? roomHref(propertyId, lastCreated.id, back)
      : undefined,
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
    savedId,
    savedHref: savedId ? roomHref(propertyId, savedId, back) : undefined,
    recoverCommitted: () => {
      if (savedId && !busy && savedIdentity.current === identity)
        void synchronize(savedId);
    },
    snapshot,
    buildings,
    floors,
    building,
    changeLocationMode: (locationMode: 'independent' | 'building') => {
      setValues((current) => ({
        ...current,
        locationMode,
        buildingId: '',
        floorId: '',
      }));
      command.setErrors(
        Object.fromEntries(
          Object.entries(command.errors).filter(
            ([key]) => !['buildingId', 'floorId'].includes(key),
          ),
        ),
      );
    },
    changeBuilding: (buildingId: string) => {
      setValues((current) => ({ ...current, buildingId, floorId: '' }));
      command.setErrors(
        Object.fromEntries(
          Object.entries(command.errors).filter(([key]) =>
            ['buildingId', 'floorId'].every((field) => field !== key),
          ),
        ),
      );
    },
    changeFloor: (floorId: string) => {
      setValues((current) => ({ ...current, floorId }));
      command.setErrors(
        Object.fromEntries(
          Object.entries(command.errors).filter(([key]) => key !== 'floorId'),
        ),
      );
    },
  };
};
