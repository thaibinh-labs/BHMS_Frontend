import type { ListInput } from '@/lib/api-contracts';
import {
  actorQueryKey,
  queryDescriptor,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'access' } as const;

export const accessKeys = {
  /** `propertyId: null` is the A01 global directory, shared with the Users list. */
  users: (
    actor: QueryActor,
    propertyId: string | null,
    input: Readonly<ListInput>,
  ) => actorQueryKey(actor, { ...own, resource: 'users', propertyId }, input),
  user: (actor: QueryActor, propertyId: string | null, userId: string) =>
    actorQueryKey(actor, { ...own, resource: 'user', propertyId, userId }),
  member: (actor: QueryActor, propertyId: string | null, userId: string) =>
    actorQueryKey(actor, { ...own, resource: 'member', propertyId, userId }),
  roles: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, { ...own, resource: 'roles', propertyId }),
  capabilities: (actor: QueryActor) =>
    actorQueryKey(actor, { ...own, resource: 'capabilities' }),
};

export const accessMemberQuery = (
  queryKey: readonly unknown[],
  userId: string,
) => {
  const key = queryDescriptor({ queryKey });

  return (
    key?.module === own.module &&
    key.resource === 'member' &&
    key.userId === userId
  );
};
