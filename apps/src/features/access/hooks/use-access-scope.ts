import { accessKeys } from '@/features/access/api/access-keys';
import type { ListInput } from '@/lib/api-contracts';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const useAccessScope = () => {
  const context = usePropertyContext();
  const session = useSession();

  const propertyId =
    context.selection.kind === 'property' ? context.selection.propertyId : null;
  const global =
    context.selection.kind === 'all' &&
    Boolean(session.actor?.hasGlobalPropertyAccess);

  return {
    context,
    ...session,
    propertyId,
    global,
    ready: context.status === 'ready',
    canUsers: context.can('access.users.manage'),
    canRoles: context.can('access.roles.manage'),
    keys: {
      users: (input: ListInput) =>
        accessKeys.users(session.actor, propertyId, input),
      user: (userId: string) =>
        accessKeys.user(session.actor, propertyId, userId),
      member: (userId: string) =>
        accessKeys.member(session.actor, propertyId, userId),
      roles: () => accessKeys.roles(session.actor, propertyId),
    },
  };
};
