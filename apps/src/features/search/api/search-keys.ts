import { actorQueryKey, type QueryActor } from '@/lib/query-keys';

/**
 * The term can be a phone or a document number, so it never enters a key: a key holds an opaque
 * id that changes with each submitted term.
 */
export const searchKeys = {
  results: (actor: QueryActor, submission: number) =>
    actorQueryKey(
      actor,
      { module: 'search', resource: 'results' },
      {
        submission,
      },
    ),
};
