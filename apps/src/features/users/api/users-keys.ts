import {
  actorQueryKey,
  actorRevisionPolicy,
  queryDescriptor,
  type QueryActor,
} from '@/lib/query-keys';

import type { UserListInput } from './users';

const own = { module: 'users' } as const;

export const usersKeys = {
  list: (actor: QueryActor, input: Readonly<UserListInput>) =>
    actorQueryKey(actor, { ...own, resource: 'list' }, input),
  account: (actor: QueryActor, userId: string) =>
    actorQueryKey(actor, { ...own, resource: 'account', userId }),
  roles: (actor: QueryActor) =>
    actorQueryKey(actor, { ...own, resource: 'roles' }),
};

/** Account lists and this account, never roles or hierarchy reads. */
export const profileRefreshPolicy =
  (actor: QueryActor, userId: string) =>
  (query: { queryKey: readonly unknown[] }) => {
    if (!actorRevisionPolicy(actor)(query)) return false;
    const key = queryDescriptor(query);

    return (
      key?.module === 'users' &&
      (key.resource === 'list' ||
        (key.resource === 'account' && key.userId === userId))
    );
  };
