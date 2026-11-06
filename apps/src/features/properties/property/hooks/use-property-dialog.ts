import * as React from 'react';

import {
  hierarchyLifecycleSchema,
  propertyUpdateSchema,
  type PropertyCreate as PropertyCreateInput,
} from '@/features/properties/api/hierarchy-contracts';
import { propertiesApi } from '@/features/properties/api/properties';
import type { Property } from '@/features/properties/api/property-contracts';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { useFormChanges } from '@/lib/form-changes';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm } from '@/lib/unsaved-changes';

import { project } from './property-form-values';

export const usePropertyDialog = ({
  initial,
  mode,
  close,
  committed,
}: {
  initial: Property;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  committed: (next: Property) => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = usePropertyContext();
  const command = usePropertyCommand({
    authority: mode === 'lifecycle' ? 'global-property' : 'property-manage',
  });

  const [snapshot, setSnapshot] = React.useState(initial);
  const [values, setValues] = React.useState<PropertyCreateInput>(initial);
  const [reason, setReason] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);

  const busy = command.busy || command.isRecovering;

  const changes = useFormChanges({ values, initialValues: initial, project });

  const dirty = changes.changed || Boolean(reason) || confirmed;
  const stale = context.property?.version !== snapshot.version;
  const permitted =
    mode === 'lifecycle'
      ? Boolean(
          actor?.hasGlobalPropertyAccess &&
            actor.globalCapabilities.includes('property.create'),
        )
      : context.can('property.manage');

  useDirtyForm(dirty, busy);

  const requestClose = () => {
    if (busy) return;
    close();
  };

  const title =
    mode === 'edit'
      ? t('properties:editProperty')
      : snapshot.status === 'active'
        ? t('common:deactivateProperty')
        : t('common:reactivateProperty');

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || command.blocked || stale || !permitted) return;
    if (mode === 'edit' && !changes.changed) return;
    const input = command.validate(
      mode === 'edit' ? propertyUpdateSchema : hierarchyLifecycleSchema,
      mode === 'edit'
        ? { ...values, version: snapshot.version }
        : { reason, version: snapshot.version },
    );
    if (!input) return;

    if (mode === 'lifecycle' && !confirmed) {
      command.setErrors({
        confirmation: t('properties:confirmTheActionBeforeContinuing'),
      });

      return;
    }

    const result = await command.run(() =>
      mode === 'edit'
        ? propertiesApi.update(snapshot.id, propertyUpdateSchema.parse(input))
        : propertiesApi.lifecycle(
            snapshot.id,
            snapshot.status === 'active' ? 'deactivate' : 'reactivate',
            hierarchyLifecycleSchema.parse(input),
          ),
    );
    if (!result) return;
    const next = { ...snapshot, ...result };
    command.accept(next);
    committed(next);
    setSnapshot(next);
    setValues(next);
    changes.acceptCommitted(next);
    setReason('');
    setConfirmed(false);
    if (await command.finish()) close();
  };

  return {
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    busy,
    changes,
    stale,
    permitted,
    requestClose,
    title,
    command,
    submit,
  };
};
