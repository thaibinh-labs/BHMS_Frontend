import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';

import { propertyCreateSchema } from '@/features/properties/api/hierarchy-contracts';
import { propertiesApi } from '@/features/properties/api/properties';
import type { Property } from '@/features/properties/api/property-contracts';
import { propertyHref } from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { useFormChanges } from '@/lib/form-changes';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { project, empty } from './property-form-values';

export const usePropertyCreateForm = (close?: () => void) => {
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = usePropertyCommand({ authority: 'global-property' });
  const { actor } = useSession();

  const permitted = Boolean(
    actor?.isActive &&
      actor.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );

  const [values, setValues] = React.useState(empty);
  const [created, setCreated] = React.useState<Property | null>(null);

  const changes = useFormChanges({ values, initialValues: empty, project });

  const busy = command.busy || command.isRecovering;

  useDirtyForm(!created && changes.changed, busy);

  const back = propertyReturnHref(location.search);

  const leave = (path: string) =>
    guard ? guard.approved(() => navigate(path)) : navigate(path);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || command.blocked || created || !permitted) return;
    const input = command.validate(propertyCreateSchema, values);
    if (!input) return;
    const result = await command.run(() => propertiesApi.create(input));
    if (!result) return;
    command.accept(result);
    setCreated(result);
    changes.acceptCommitted(result);

    if (await command.finish()) {
      if (close) close();
      else leave(propertyHref(result.id, back));
    }
  };

  return {
    navigate,
    guard,
    command,
    permitted,
    values,
    setValues,
    created,
    changes,
    busy,
    back,
    submit,
  };
};
