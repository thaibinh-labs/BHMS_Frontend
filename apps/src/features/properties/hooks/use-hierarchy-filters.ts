import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

export const useHierarchyFilters = () => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const search = params.get('q') ?? '';
  const page = Number(params.get('page') ?? 1);
  const pageSize = Number(params.get('pageSize') ?? 20);
  const status = params.get('status') ?? '';
  const valid =
    Number.isSafeInteger(page) &&
    page > 0 &&
    Number.isInteger(pageSize) &&
    pageSize > 0 &&
    pageSize <= 100 &&
    search.length <= 100 &&
    ['', 'active', 'inactive'].includes(status);
  const [searchDraft, setSearchDraft] = React.useState(search);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const composing = React.useRef(false);
  const localNavigation = React.useRef<string | null>(null);
  const cancelPending = () => clearTimeout(timer.current);
  const update = (key: string, value: string) => {
    if (key === 'page') {
      cancelPending();
      setSearchDraft(search);
    }
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    localNavigation.current = next.toString();
    setParams(next, { replace: true });
  };
  const applySearch = React.useRef(update);
  applySearch.current = update;
  const changeSearch = (value: string) => {
    setSearchDraft(value);
    cancelPending();
    if (!composing.current)
      timer.current = setTimeout(() => applySearch.current('q', value), 350);
  };
  React.useEffect(() => {
    if (
      localNavigation.current !==
      new URLSearchParams(location.search).toString()
    ) {
      cancelPending();
      composing.current = false;
      setSearchDraft(new URLSearchParams(location.search).get('q') ?? '');
    }
    localNavigation.current = null;
  }, [location.key, location.pathname, location.search]);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const reset = () => {
    cancelPending();
    composing.current = false;
    setSearchDraft('');
    const next = new URLSearchParams(params);
    ['q', 'status', 'page', 'pageSize'].forEach((key) => next.delete(key));
    localNavigation.current = next.toString();
    setParams(next, { replace: true });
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
