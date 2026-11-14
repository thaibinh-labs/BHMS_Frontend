import { userDirectoryKey } from '@/features/access/user-directory';
import {
  actorQueryKey,
  actorRevisionPolicy,
  queryDescriptor,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'users' } as const;

export const usersKeys = {
  list: userDirectoryKey,
  account: (actor: QueryActor, userId: string) =>
    actorQueryKey(actor, { ...own, resource: 'account', userId }),
};

/** Account lists, this account and its Access user documents, never member/roles/hierarchy. */
export const profileRefreshPolicy =
  (actor: QueryActor, userId: string) =>
  (query: { queryKey: readonly unknown[] }) => {
    if (!actorRevisionPolicy(actor)(query)) return false;
    const key = queryDescriptor(query);

    return (
      (key?.module === 'users' &&
        key.resource === 'account' &&
        key.userId === userId) ||
      (key?.module === 'access' &&
        (key.resource === 'users' ||
          (key.resource === 'user' && key.userId === userId)))
    );
  };
