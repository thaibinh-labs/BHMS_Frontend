import * as React from 'react';
import { useSearchParams } from 'react-router';

/**
 * The text box of a list page: typing is debounced into one URL parameter, and the page resets.
 * While an IME composes, nothing is committed, so half-typed Vietnamese is never searched.
 */
export const useUrlSearch = ({
  name = 'q',
  delay = 350,
  maxLength = 100,
}: { name?: string; delay?: number; maxLength?: number } = {}) => {
  const [params, setParams] = useSearchParams();
  const committed = (params.get(name) ?? '').slice(0, maxLength);

  const [draft, setDraft] = React.useState(committed);
  const composing = React.useRef(false);
  const pushed = React.useRef(committed);

  const commit = React.useCallback(
    (value: string) => {
      pushed.current = value;
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set(name, value);
          else next.delete(name);
          next.delete('page');

          return next;
        },
        { replace: true },
      );
    },
    [name, setParams],
  );

  // Follow the URL only when something else changed it (back button, a reset link).
  React.useEffect(() => {
    if (committed !== pushed.current) {
      pushed.current = committed;
      setDraft(committed);
    }
  }, [committed]);

  React.useEffect(() => {
    if (composing.current || draft === committed) return undefined;
    const timer = window.setTimeout(() => {
      // applyTo already wrote this text together with another parameter.
      if (pushed.current !== draft) commit(draft);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [commit, committed, delay, draft]);

  return {
    /** What the box shows. */
    value: draft,
    /** What the list is filtered by. */
    committed,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setDraft(event.target.value),
    onCompositionStart: () => {
      composing.current = true;
    },
    onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => {
      composing.current = false;
      setDraft(event.currentTarget.value);
    },
    /**
     * Put the pending text into a URLSearchParams another writer is about to commit, so the two
     * changes land in one navigation. Two navigations in a row would each start from a stale copy
     * and the later one would drop the earlier one's parameter.
     */
    applyTo: (next: URLSearchParams) => {
      if (composing.current) return;
      pushed.current = draft;
      if (draft) next.set(name, draft);
      else next.delete(name);
    },
    clear: () => {
      setDraft('');
      commit('');
    },
  };
};

export type UrlSearch = ReturnType<typeof useUrlSearch>;
