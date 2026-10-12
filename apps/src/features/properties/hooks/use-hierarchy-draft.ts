import * as React from 'react';

import { useFormChanges, type SemanticValue } from '@/lib/form-changes';

/** Background reads never adopt a draft. Only explicit reload or a committed write does. */
export const useHierarchyDraft = <RecordType, Values>({
  initial,
  toValues,
  project,
}: {
  initial?: RecordType;
  toValues: (record?: RecordType) => Values;
  project: (values: Values) => SemanticValue;
}) => {
  const [snapshot, setSnapshot] = React.useState(initial);
  const [values, setValues] = React.useState(() => toValues(initial));
  const [reason, setReason] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [created, setCreated] = React.useState<RecordType | null>(null);
  const [loading, setLoading] = React.useState(false);
  const changes = useFormChanges({ values, initialValues: values, project });
  const resetLifecycle = () => {
    setReason('');
    setConfirmed(false);
  };
  const adopt = (
    record: RecordType,
    kind: 'reload' | 'commit',
    creation = false,
  ) => {
    const next = toValues(record);
    setSnapshot(record);
    setValues(next);
    if (kind === 'reload') changes.acceptReload(next);
    else changes.acceptCommitted(next);
    resetLifecycle();
    if (creation) setCreated(record);
  };
  return {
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
    dirty: !created && (changes.changed || Boolean(reason) || confirmed),
    resetLifecycle,
    acceptReload: (record: RecordType) => adopt(record, 'reload'),
    acceptCommitted: (record: RecordType, creation: boolean) =>
      adopt(record, 'commit', creation),
  };
};
