import { act, renderHook } from '@testing-library/react';
import { useForm } from 'react-hook-form';

import {
  semanticSnapshot,
  useFormChanges,
  useRHFFormChanges,
} from './form-changes';

type Values = { name: string; grants: string[]; revision: number };

const project = (values: Values) => ({
  name: values.name.trim(),
  grants: [...new Set(values.grants)].sort(),
});

const original: Values = { name: 'An', grants: ['read', 'write'], revision: 1 };

test('semantic projections ignore key order while retaining array order unless a feature normalizes it', () => {
  expect(semanticSnapshot({ b: 2, a: 1 })).toBe(
    semanticSnapshot({ a: 1, b: 2 }),
  );
  expect(semanticSnapshot(['a', 'b'])).not.toBe(semanticSnapshot(['b', 'a']));
  expect(() => semanticSnapshot(Number.NaN)).toThrow('finite');
});

test('normalization and reverting produce zero writes, regardless of revision/display-only changes', () => {
  const writes = vi.fn();
  const { result, rerender } = renderHook(
    ({ values }) =>
      useFormChanges({ values, initialValues: original, project }),
    { initialProps: { values: original } },
  );
  const equivalent = {
    name: ' An ',
    grants: ['write', 'read', 'read'],
    revision: 9,
  };
  rerender({ values: equivalent });
  expect(result.current.changed).toBe(false);
  result.current.guardSubmit(writes)(equivalent);
  expect(writes).not.toHaveBeenCalled();
  rerender({ values: { ...original, name: 'Bình' } });
  expect(result.current.changed).toBe(true);
  result.current.guardSubmit(writes)({ ...original, name: 'Bình' });
  expect(writes).toHaveBeenCalledTimes(1);
  rerender({ values: original });
  expect(result.current.changed).toBe(false);
});

test('background props do not replace a baseline; authoritative commit preserves edits made while pending', () => {
  const { result, rerender } = renderHook(
    ({ values, initialValues }) =>
      useFormChanges({ values, initialValues, project }),
    { initialProps: { values: original, initialValues: original } },
  );
  const draft = { ...original, name: 'Bình' };
  const server = { ...original, name: 'Server', revision: 2 };
  rerender({ values: draft, initialValues: server });
  expect(result.current.changed).toBe(true);
  act(() => result.current.acceptCommitted(server));
  expect(result.current.changed).toBe(true);
  const writes = vi.fn();
  result.current.guardSubmit(writes)(server);
  expect(writes).not.toHaveBeenCalled();
  rerender({ values: server, initialValues: server });
  expect(result.current.changed).toBe(false);
  act(() => result.current.acceptReload(draft));
  rerender({ values: draft, initialValues: server });
  expect(result.current.changed).toBe(false);
});

test('RHF changes and reset-to-equivalent values share semantic detection and submit guards', () => {
  const { result } = renderHook(() => {
    const form = useForm<Values>({ defaultValues: original });

    return { form, changes: useRHFFormChanges(form, project) };
  });
  act(() => result.current.form.setValue('name', 'Bình'));
  expect(result.current.changes.changed).toBe(true);
  act(() => result.current.form.setValue('name', ' An '));
  expect(result.current.changes.changed).toBe(false);
  const writes = vi.fn();
  result.current.changes.guardSubmit(writes)(result.current.form.getValues());
  expect(writes).not.toHaveBeenCalled();
});
