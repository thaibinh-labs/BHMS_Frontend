import * as React from 'react';
import {
  useLocation,
  useSearchParams,
  type SetURLSearchParams,
} from 'react-router';

import { hierarchyFilterKeys } from '@/lib/property-workspace-search';

type Keys = Record<keyof typeof hierarchyFilterKeys, string>;

const signatureOf = (params: URLSearchParams, keys: Keys) =>
  JSON.stringify(Object.values(keys).map((key) => params.getAll(key)));

export const useHierarchyFilters = (
  keys: Keys = hierarchyFilterKeys,
  resetKey = '',
  source?: { params: URLSearchParams; setParams: SetURLSearchParams },
) => {
  const [urlParams, setUrlParams] = useSearchParams();

  const { params, setParams } = source ?? {
    params: urlParams,
    setParams: setUrlParams,
  };

  const location = useLocation();

  const search = params.get(keys.q) ?? '';
  const signature = signatureOf(params, keys);
  const scope = `${location.pathname}:${resetKey}`;

  const previousScope = React.useRef(scope);

  const page = Number(params.get(keys.page) ?? 1);
  const pageSize = Number(params.get(keys.pageSize) ?? 20);
  const status = params.get(keys.status) ?? '';
  const valid =
    Object.values(keys).every((key) => params.getAll(key).length <= 1) &&
    Number.isSafeInteger(page) &&
    page > 0 &&
    page <= 2147483647 &&
    Number.isInteger(pageSize) &&
    pageSize > 0 &&
    pageSize <= 100 &&
    search.length <= 100 &&
    ['', 'active', 'inactive'].includes(status);

  const [searchDraft, setSearchDraft] = React.useState(search);
  const draft = React.useRef(search);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const composing = React.useRef(false);
  const localNavigation = React.useRef<string | null>(null);

  const cancelPending = () => clearTimeout(timer.current);

  const update = (key: string, value: string, replace = false) => {
    cancelPending();
    if (key === 'q') draft.current = value;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (draft.current) next.set(keys.q, draft.current);
        else next.delete(keys.q);
        const owned = keys[key as keyof Keys];

        if (owned) {
          if (value) next.set(owned, value);
          else next.delete(owned);
        }

        if (key !== 'page') next.delete(keys.page);
        localNavigation.current = signatureOf(next, keys);

        return next;
      },
      { replace },
    );
  };

  const applySearch = React.useRef(update);

  applySearch.current = update;

  const changeSearch = (value: string) => {
    draft.current = value;
    setSearchDraft(value);
    cancelPending();
    if (!composing.current)
      timer.current = setTimeout(
        () => applySearch.current('q', value, true),
        350,
      );
  };

  React.useEffect(() => {
    if (
      previousScope.current !== scope ||
      localNavigation.current !== signature
    ) {
      cancelPending();
      composing.current = false;
      draft.current = search;
      setSearchDraft(draft.current);
    }

    localNavigation.current = null;
    previousScope.current = scope;
  }, [signature, scope, search]);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const reset = () => {
    cancelPending();
    composing.current = false;
    draft.current = '';
    setSearchDraft('');
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.values(keys).forEach((key) => next.delete(key));
      localNavigation.current = signatureOf(next, keys);

      return next;
    });
  };

  return {
    input: {
      search,
      page,
      pageSize,
      status:
        status === 'active' || status === 'inactive'
          ? (status as 'active' | 'inactive')
          : undefined,
    },
    valid,
    searchDraft,
    changeSearch,
    compositionStart: () => {
      composing.current = true;
      cancelPending();
    },
    compositionEnd: (value: string) => {
      composing.current = false;
      changeSearch(value);
    },
    update,
    reset,
    active: Boolean(search || status || page !== 1 || !valid),
  };
};
