import { useRef, useState } from 'react';
import {
  useWatch,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form';

import { useTranslate } from '@/lib/i18n/instance';

export type SemanticValue =
  | null
  | boolean
  | string
  | number
  | readonly SemanticValue[]
  | {
      readonly [key: string]: SemanticValue | undefined;
    };

/** Features normalize domain equivalence; this only stabilizes object key order. */
export const semanticSnapshot = (value: SemanticValue): string => {
  if (Array.isArray(value)) return `[${value.map(semanticSnapshot).join(',')}]`;

  if (value !== null && typeof value === 'object') {
    if (
      Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null
    )
      throw new Error('Project form values into plain semantic data.');

    return `{${Object.keys(value)
      .sort()
      .filter(
        (key) =>
          (value as Record<string, SemanticValue | undefined>)[key] !==
          undefined,
      )
      .map(
        (key) =>
          `${JSON.stringify(key)}:${semanticSnapshot((value as Record<string, SemanticValue>)[key])}`,
      )
      .join(',')}}`;
  }

  if (typeof value === 'number' && !Number.isFinite(value))
    throw new Error('Semantic numbers must be finite.');
  const serialized = JSON.stringify(value);
  if (serialized === undefined)
    throw new Error('Project form values into serializable semantic data.');

  return serialized;
};

/** Baselines change only on an explicit authoritative commit/reload, never on props/refetch. */
export const useFormChanges = <T>({
  values,
  initialValues,
  project,
}: {
  values: T;
  initialValues: T;
  project: (values: T) => SemanticValue;
}) => {
  const t = useTranslate();

  const baseline = useRef<string>();

  if (baseline.current === undefined)
    baseline.current = semanticSnapshot(project(initialValues));

  const [, update] = useState(0);

  const accept = (authoritativeValues: T) => {
    baseline.current = semanticSnapshot(project(authoritativeValues));
    update((version) => version + 1);
  };

  const changed = semanticSnapshot(project(values)) !== baseline.current;

  return {
    changed,
    unchangedReason: changed ? undefined : t('common:noChanges'),
    acceptCommitted: accept,
    acceptReload: accept,
    /** Invoke with current submitted values; unchanged input produces zero writes. */
    guardSubmit:
      <R>(submit: (input: T) => R) =>
      (input: T): R | undefined => {
        if (semanticSnapshot(project(input)) === baseline.current)
          return undefined;

        return submit(input);
      },
  };
};

/** Subscribe to RHF values while keeping field reset and revision adoption feature-owned. */
export const useRHFFormChanges = <T extends FieldValues>(
  form: UseFormReturn<T>,
  project: (values: T) => SemanticValue,
) => {
  useWatch({ control: form.control });

  return useFormChanges({
    values: form.getValues(),
    initialValues: form.getValues(),
    project,
  });
};
