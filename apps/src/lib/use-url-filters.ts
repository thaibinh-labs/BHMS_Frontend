import * as React from 'react';
import { useSearchParams } from 'react-router';

export type FilterValues<F extends string> = Record<F, string>;

/**
 * The filters and page of a list that live in the URL. The form edits a draft; `apply` writes
 * it to the URL in one navigation and goes back to the first page. Checking the draft stays
 * with the list. Personal data never goes in the URL, so it must not be one of the names.
 * `defaults` apply when the list is opened with none of its filters in the URL, and are
 * written there at once, so clearing them shows everything.
 */
export const useUrlFilters = <F extends string>(
  names: readonly F[],
  defaults: Partial<FilterValues<F>> = {},
) => {
  const [params, setParams] = useSearchParams();
  const read = (source: URLSearchParams) =>
    Object.fromEntries(
      names.map((name) => [name, source.get(name) ?? '']),
    ) as FilterValues<F>;
  const arriving = React.useRef(
    Object.keys(defaults).length > 0 &&
      names.every((name) => !params.has(name)),
  );
  // The defaults hold until the URL carries them, so no render in between asks for everything.
  if (arriving.current && names.some((name) => params.has(name)))
    arriving.current = false;

  const applied = arriving.current
    ? { ...read(params), ...defaults }
    : read(params);
  const [draft, setDraft] = React.useState(applied);

  const apply = (next: FilterValues<F>) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        for (const name of names)
          if (next[name]) copy.set(name, next[name]);
          else copy.delete(name);
        copy.delete('page');

        return copy;
      },
      { replace: true },
    );

  React.useEffect(() => {
    if (arriving.current) apply(applied);
    // Runs once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    page: Math.max(1, Number(params.get('page')) || 1),
    applied,
    /** The applied values joined, for a query key. */
    criteria: names.map((name) => applied[name]).join('|'),
    active: names.some((name) => applied[name]),
    /** Every filter cleared. */
    empty: read(new URLSearchParams()),
    draft,
    setDraft,
    change: (name: F, value: string) =>
      setDraft((current) => ({ ...current, [name]: value })),
    apply,
    clear: () => {
      const empty = read(new URLSearchParams());
      setDraft(empty);
      apply(empty);
    },
    setPage: (next: number) =>
      setParams(
        (current) => {
          const copy = new URLSearchParams(current);
          if (next > 1) copy.set('page', String(next));
          else copy.delete('page');

          return copy;
        },
        { replace: true },
      ),
  };
};
