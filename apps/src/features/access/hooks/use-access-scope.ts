import { usePropertyContext } from '@/lib/property-context';
import { accessKeys } from '@/lib/query-keys';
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
    key: (...parts: unknown[]) =>
      accessKeys.scoped(session.actor, propertyId, ...parts),
  };
};
