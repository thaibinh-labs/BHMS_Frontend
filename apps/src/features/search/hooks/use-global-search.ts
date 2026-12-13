import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { useSession } from '@/lib/session/session-provider';

import { searchApi } from '../api/search';
import { searchTermMax, searchTermMin } from '../api/search-contracts';
import { searchKeys } from '../api/search-keys';

const pause = 300;

// An opaque id per searched term: the key must not carry the term itself.
let submissions = 0;

/**
 * The header search. The term stays in memory: never in the URL, a log or a query key. Typing
 * searches by itself after a pause, and only once the term is long enough to mean something.
 */
export const useGlobalSearch = () => {
  const { actor } = useSession();
  const [term, setTerm] = React.useState('');
  const [searched, setSearched] = React.useState<{
    id: number;
    term: string;
  } | null>(null);
  const trimmed = term.trim();
  const valid =
    trimmed.length >= searchTermMin && trimmed.length <= searchTermMax;

  React.useEffect(() => {
    if (!valid) {
      setSearched(null);

      return;
    }

    const timer = setTimeout(() => {
      submissions += 1;
      setSearched({ id: submissions, term: trimmed });
    }, pause);

    return () => clearTimeout(timer);
  }, [trimmed, valid]);

  const query = useQuery({
    queryKey: searchKeys.results(actor, searched?.id ?? 0),
    queryFn: ({ signal }) => searchApi.search({ term: searched!.term }, signal),
    enabled: Boolean(actor && searched),
    // Results hold personal data, so they leave memory soon after the box closes.
    gcTime: 30_000,
    staleTime: 0,
    // The last results stay while the next term loads, so the list does not flash a skeleton.
    placeholderData: keepPreviousData,
    retry: false,
    meta: { feedback: 'silent' },
  });

  return {
    term,
    setTerm,
    valid,
    short: trimmed.length > 0 && !valid,
    waiting: valid && (!searched || searched.term !== trimmed),
    query,
  };
};
