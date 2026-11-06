import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { useNotifications } from '@/components/ui/notifications';
import {
  PropertyContext,
  type PropertyContextValue,
  type PropertySelection,
} from '@/lib/property-context';
import { createAppQueryClient } from '@/lib/react-query';
import { fixtureActors } from '@/lib/session/fixture-actors';
import type { CurrentActor } from '@/lib/session/session-contract';
import { SessionProvider, useSession } from '@/lib/session/session-provider';
import {
  fixtureIds,
  mockPropertyAccess,
} from '@/testing/mocks/access-fixtures';

import { useEditorAuthority } from './use-editor-authority';

const propertyId = fixtureIds.propertyA;
const capability = 'access.roles.manage';

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((complete) => {
    resolve = complete;
  });

  return { promise, resolve };
};

const mountAuthority = async (
  global = false,
  actor = fixtureActors.Delegate,
) => {
  const client = createAppQueryClient();
  const access = mockPropertyAccess(actor.id, propertyId)!;
  const revalidateAuthority = vi.fn(async () => ({ actor, access }));
  const getCurrentActor = vi.fn(
    async (): Promise<CurrentActor | null> => actor,
  );
  const port = {
    restore: async () => actor,
    getCurrentActor,
    signIn: async () => actor,
    refresh: async () => actor,
    signOut: async () => undefined,
  };
  let context: PropertyContextValue = {
    selection: global ? { kind: 'all' } : { kind: 'property', propertyId },
    status: 'ready',
    property: null,
    access,
    error: null,
    can: () => true,
    switchTo: () => undefined,
    revalidateAuthority,
    revalidate: async () => access,
    contextSearch: global ? '?scope=all' : `?propertyId=${propertyId}`,
    isValidating: false,
  };

  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>
      <SessionProvider port={port}>
        <PropertyContext.Provider value={context}>
          {children}
        </PropertyContext.Provider>
      </SessionProvider>
    </QueryClientProvider>
  );

  const view = renderHook(
    ({ enabled }) => ({
      authority: useEditorAuthority('target', capability, enabled),
      session: useSession(),
    }),
    { wrapper, initialProps: { enabled: false } },
  );
  await waitFor(() =>
    expect(view.result.current.session.status).toBe('authenticated'),
  );

  return {
    ...view,
    actor,
    access,
    client,
    revalidateAuthority,
    getCurrentActor,
    select: (selection: PropertySelection) => {
      context = { ...context, selection };
      view.rerender({ enabled: false });
    },
  };
};

test.each([fixtureActors.Delegate, fixtureActors.Owner])(
  'scoped authority uses the coordinator once and preserves global semantics for $displayName',
  async (actor) => {
    const view = await mountAuthority(false, actor);
    await act(async () => {
      await expect(view.result.current.authority.verify()).resolves.toEqual({
        global: actor.hasGlobalPropertyAccess,
        capabilities: view.access.effectiveCapabilities,
        access: view.access,
      });
    });
    expect(view.revalidateAuthority).toHaveBeenCalledTimes(1);
    expect(view.revalidateAuthority).toHaveBeenCalledWith({
      errorScope: 'caller',
    });
    expect(view.getCurrentActor).not.toHaveBeenCalled();
  },
);

test.each([
  'identity',
  'inactive',
  'revision',
  'property',
  'capability',
] as const)(
  'scoped authority rejects an invalid %s before a command can run',
  async (reason) => {
    const view = await mountAuthority();
    const actor = {
      ...view.actor,
      ...(reason === 'identity' ? { id: fixtureActors.Owner.id } : {}),
      ...(reason === 'inactive' ? { isActive: false } : {}),
    };
    view.revalidateAuthority.mockResolvedValue({
      actor,
      access: {
        ...view.access,
        ...(reason === 'revision'
          ? { accessVersion: fixtureActors.Owner.accessVersion }
          : {}),
        ...(reason === 'property' ? { propertyId: fixtureIds.propertyB } : {}),
        ...(reason === 'capability' ? { effectiveCapabilities: [] } : {}),
      },
    });
    const write = vi.fn();
    await act(async () => {
      await expect(
        view.result.current.authority.verify().then(write),
      ).rejects.toMatchObject({ kind: 'forbidden', status: 403 });
    });
    expect(write).not.toHaveBeenCalled();
  },
);

test.each(['property', 'kind', 'session', 'revision'] as const)(
  'pending scoped authority rejects a %s change',
  async (change) => {
    const view = await mountAuthority();
    const pending = deferred<{
      actor: CurrentActor;
      access: typeof view.access;
    }>();
    view.revalidateAuthority.mockReturnValueOnce(pending.promise);
    const write = vi.fn();
    const verification = view.result.current.authority.verify().then(write);
    const outcome = verification.catch((cause: unknown) => cause);
    await act(async () => {
      if (change === 'property')
        view.select({ kind: 'property', propertyId: fixtureIds.propertyB });
      if (change === 'kind') view.select({ kind: 'none' });
      if (change === 'session') view.result.current.session.endLocalSession();

      if (change === 'revision') {
        view.getCurrentActor.mockResolvedValue({
          ...view.actor,
          accessVersion: fixtureActors.Owner.accessVersion,
        });
        await view.result.current.session.revalidateActor();
      }
    });
    await act(async () => {
      pending.resolve({ actor: view.actor, access: view.access });
      expect(await outcome).toMatchObject({ kind: 'forbidden' });
    });
    expect(write).not.toHaveBeenCalled();
  },
);

test('global authority revalidates the actor once without a scoped authority read', async () => {
  const view = await mountAuthority(true, fixtureActors.Owner);
  await act(async () => {
    await expect(view.result.current.authority.verify()).resolves.toEqual({
      global: true,
      capabilities: view.actor.globalCapabilities,
      access: null,
    });
  });
  expect(view.getCurrentActor).toHaveBeenCalledTimes(1);
  expect(view.revalidateAuthority).not.toHaveBeenCalled();
});

test.each(['inactive', 'identity', 'capability', 'revision'] as const)(
  'global authority rejects an invalid %s',
  async (reason) => {
    const view = await mountAuthority(true, fixtureActors.Owner);
    view.getCurrentActor.mockResolvedValue({
      ...view.actor,
      ...(reason === 'inactive' ? { isActive: false } : {}),
      ...(reason === 'identity' ? { id: fixtureActors.Delegate.id } : {}),
      ...(reason === 'capability' ? { globalCapabilities: [] } : {}),
      ...(reason === 'revision'
        ? { accessVersion: fixtureActors.Delegate.accessVersion }
        : {}),
    });
    await act(async () => {
      await expect(
        view.result.current.authority.verify(),
      ).rejects.toMatchObject({
        kind: 'forbidden',
      });
    });
  },
);

test('global authority rejects a scope switch while the actor read is pending', async () => {
  const view = await mountAuthority(true, fixtureActors.Owner);
  const pending = deferred<CurrentActor | null>();
  view.getCurrentActor.mockReturnValueOnce(pending.promise);
  const verification = view.result.current.authority.verify();
  const outcome = verification.catch((cause: unknown) => cause);
  act(() => view.select({ kind: 'property', propertyId }));
  await act(async () => {
    pending.resolve(view.actor);
    expect(await outcome).toMatchObject({ kind: 'forbidden' });
  });
});

test('disabled editors perform no authority reads and recovery reports one normalized error', async () => {
  const view = await mountAuthority();
  expect(view.revalidateAuthority).not.toHaveBeenCalled();
  expect(view.getCurrentActor).not.toHaveBeenCalled();
  view.revalidateAuthority.mockRejectedValue(new Error('Obsolete scope'));
  await act(async () => {
    await expect(view.result.current.authority.recheck()).resolves.toBe(false);
  });
  expect(view.result.current.authority.error).toMatchObject({
    kind: 'unexpected',
  });
  expect(useNotifications.getState().notifications).toHaveLength(1);
});
