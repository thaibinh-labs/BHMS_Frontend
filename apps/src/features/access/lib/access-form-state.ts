import * as React from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { useRHFFormChanges, type SemanticValue } from '@/lib/form-changes';
import { useDirtyForm } from '@/lib/unsaved-changes';

import type { MemberAccessWrite } from '../api/access-contracts';

export const projectMemberAccess = (value: MemberAccessWrite) => ({
  roleId: value.roleId,
  extraCapabilities: [...new Set(value.extraCapabilities)].sort(),
});

/** A feature-owned revision baseline; cached reads may follow only a pristine form. */
export const useAccessFormState = <T extends FieldValues>({
  form,
  initial,
  pending,
  revision,
  project,
}: {
  form: UseFormReturn<T>;
  initial: T;
  pending: boolean;
  revision: (value: T) => string | undefined;
  project: (value: T) => SemanticValue;
}) => {
  const [baseline, setBaseline] = React.useState(initial);

  const changes = useRHFFormChanges(form, project);

  const acceptCommitted = (data: T) => {
    form.reset(data);
    setBaseline(data);
    changes.acceptCommitted(data);
  };

  const acceptReload = (data: T) => {
    form.reset(data);
    setBaseline(data);
    changes.acceptReload(data);
  };

  React.useEffect(() => {
    if (
      revision(initial) !== revision(baseline) &&
      !changes.changed &&
      !pending
    ) {
      form.reset(initial);
      setBaseline(initial);
      changes.acceptReload(initial);
    }
  }, [initial, baseline, changes, pending, revision, form]);

  useDirtyForm(changes.changed, pending);

  return {
    ...changes,
    baseline,
    stale: revision(initial) !== revision(baseline),
    acceptCommitted,
    acceptReload,
  };
};

export const accessRecoveryRequired = (kind?: string) =>
  ['forbidden', 'concurrency-conflict', 'unexpected'].includes(kind ?? '');
