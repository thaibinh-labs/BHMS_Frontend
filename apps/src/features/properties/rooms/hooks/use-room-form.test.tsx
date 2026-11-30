import { QueryClientProvider, QueryObserver } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { FormEvent, PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router';

import { useNotifications } from '@/components/ui/notifications';
import { auditKeys } from '@/features/audit/api/audit-keys';
import { getProperty } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';
import {
  useRoomForm,
  type RoomFormProps,
} from '@/features/properties/rooms/hooks/use-room-form';
import { createAppQueryClient } from '@/lib/react-query';

const scope = vi.hoisted(() => ({
  actor: { id: 'actor', accessVersion: 'v1', isActive: true },
  propertyId: '10000000-0000-4000-8000-000000000001',
  authorize: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock('@/lib/session/session-provider', () => ({
  useSession: () => ({ actor: scope.actor, revalidateActor: scope.revalidate }),
}));

vi.mock('@/lib/property-context', () => {
  const context = () => ({
    can: () => true,
    property: { id: scope.propertyId },
    revalidateAuthority: scope.authorize,
  });

  return { usePropertyContext: context, useOptionalPropertyContext: context };
});

vi.mock('@/features/properties/shared/hooks/use-room-locations', () => ({
  useRoomLocations: () => ({}),
}));

vi.mock('@/features/properties/api/properties', () => ({
  getProperty: vi.fn(),
}));

const propertyId = scope.propertyId;

const room: RoomRead = {
  id: '20000000-0000-4000-8000-000000000001',
  propertyId,
  code: '101',
  typeLabel: 'Studio',
  area: '20.00',
  currentRentalAmount: '9223372036854775807',
  capacity: 2,
  buildingId: null,
  floorId: null,
  status: 'available',
  version: 1,
  propertyCode: 'P',
  propertyName: 'Property',
  buildingCode: null,
  buildingName: null,
  floorCode: null,
  floorName: null,
  currentOccupantCount: 0,
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });

  return { promise, resolve };
};

const event = { preventDefault: () => undefined, nativeEvent: {} } as FormEvent;

const mount = (props: Partial<RoomFormProps> = {}) => {
  const client = createAppQueryClient();
  client.setDefaultOptions({ queries: { retry: false, staleTime: 60000 } });
  const close = vi.fn();
  const onCreated = vi.fn();

  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );

  const view = renderHook(
    () =>
      useRoomForm({
        propertyId: scope.propertyId,
        mode: 'create',
        afterCreate: 'workspace',
        close,
        onCreated,
        ...props,
      }),
    { wrapper },
  );

  return { ...view, client, close, onCreated };
};

beforeEach(() => {
  vi.restoreAllMocks();
  scope.actor = { id: 'actor', accessVersion: 'v1', isActive: true };
  scope.propertyId = propertyId;
  scope.authorize.mockReset().mockImplementation(async () => ({
    actor: scope.actor,
    access: { effectiveCapabilities: ['property.manage'] },
  }));
  scope.revalidate.mockReset().mockImplementation(async () => scope.actor);
  vi.mocked(getProperty)
    .mockReset()
    .mockResolvedValue({ status: 'active' } as Awaited<
      ReturnType<typeof getProperty>
    >);
  vi.spyOn(roomsApi, 'create').mockResolvedValue(room);
  vi.spyOn(roomsApi, 'update').mockResolvedValue(room);
  vi.spyOn(roomsApi, 'setStatus').mockResolvedValue({
    ...room,
    status: 'inactive',
  });
  vi.spyOn(roomsApi, 'detail').mockResolvedValue(room);
  useNotifications.getState().clearNotifications();
});

const fill = (hook: ReturnType<typeof mount>) =>
  act(() =>
    hook.result.current.setValues({
      ...hook.result.current.values,
      code: room.code,
      typeLabel: room.typeLabel,
      currentRentalAmount: room.currentRentalAmount,
      capacity: '2',
    }),
  );

test.each(['create', 'edit', 'lifecycle'] as const)(
  '%s invalidates normal, Structure and Audit reads after commit even when detail fails',
  async (mode) => {
    const hook = mount({ mode, initial: mode === 'create' ? undefined : room });
    fill(hook);
    if (mode === 'edit')
      act(() =>
        hook.result.current.setValues({
          ...hook.result.current.values,
          typeLabel: 'Changed',
        }),
      );
    if (mode === 'lifecycle')
      act(() => {
        hook.result.current.setReason('Closure');
        hook.result.current.setConfirmed(true);
      });
    const keys = [
      propertyKeys.rooms(scope.actor, propertyId, {}),
      propertyKeys.structureRooms(scope.actor, propertyId, {
        independentOnly: true,
      }),
      auditKeys.events(scope.actor, propertyId, {}, 'run'),
      auditKeys.events(scope.actor, null, {}, 'global'),
    ];
    const unrelated = [
      propertyKeys.rooms({ ...scope.actor, id: 'other' }, propertyId, {}),
      propertyKeys.rooms(
        { ...scope.actor, accessVersion: 'old' },
        propertyId,
        {},
      ),
      propertyKeys.rooms(scope.actor, 'other-property', {}),
      auditKeys.detail(scope.actor, propertyId, 'event'),
    ];
    [...keys, ...unrelated].forEach((key) =>
      hook.client.setQueryData<unknown>(key, {}),
    );
    vi.mocked(roomsApi.detail).mockRejectedValue({ status: 503 });
    await act(() => hook.result.current.submit(event));
    keys.forEach((key) =>
      expect(hook.client.getQueryState(key)?.isInvalidated).toBe(true),
    );
    unrelated.forEach((key) =>
      expect(hook.client.getQueryState(key)?.isInvalidated).toBe(false),
    );
    expect(hook.result.current.committed).toBe(true);
    expect(hook.close).not.toHaveBeenCalled();
    expect(
      useNotifications.getState().notifications.map((item) => item.type),
    ).toEqual(['warning']);
    await act(() => hook.result.current.submit(event));
    expect(
      roomsApi[
        mode === 'create' ? 'create' : mode === 'edit' ? 'update' : 'setStatus'
      ],
    ).toHaveBeenCalledTimes(1);
    vi.mocked(roomsApi.detail).mockResolvedValue(room);
    await act(async () => hook.result.current.recoverCommitted());
    expect(hook.close).toHaveBeenCalledTimes(1);
    expect(hook.onCreated).toHaveBeenCalledTimes(mode === 'create' ? 1 : 0);
    hook.client.clear();
  },
);

test.each(['actor', 'property', 'revision'])(
  '%s change during ancestor read prevents an obsolete write',
  async (change) => {
    const pending = deferred<Awaited<ReturnType<typeof getProperty>>>();
    vi.mocked(getProperty).mockReturnValue(pending.promise);
    const hook = mount();
    fill(hook);
    let submission!: Promise<void>;
    await act(async () => {
      submission = hook.result.current.submit(event);
    });
    expect(getProperty).toHaveBeenCalledTimes(1);
    if (change === 'actor') scope.actor = { ...scope.actor, id: 'other' };
    if (change === 'revision')
      scope.actor = { ...scope.actor, accessVersion: 'v2' };
    if (change === 'property')
      scope.propertyId = '10000000-0000-4000-8000-000000000002';
    hook.rerender();
    await act(async () => {
      pending.resolve({ status: 'active' } as Awaited<
        ReturnType<typeof getProperty>
      >);
      await submission;
    });
    expect(roomsApi.create).not.toHaveBeenCalled();
    expect(hook.close).not.toHaveBeenCalled();
    hook.client.clear();
  },
);

test.each(['actor', 'property', 'revision'])(
  '%s change during saved-detail loading invalidates without publishing obsolete data',
  async (change) => {
    const pending = deferred<RoomRead>();
    vi.mocked(roomsApi.detail).mockReturnValue(pending.promise);
    const hook = mount();
    fill(hook);
    const oldActor = scope.actor;
    const key = propertyKeys.structureRooms(oldActor, propertyId, {});
    hook.client.setQueryData(key, {});
    let submission!: Promise<void>;
    await act(async () => {
      submission = hook.result.current.submit(event);
    });
    expect(roomsApi.create).toHaveBeenCalledTimes(1);
    if (change === 'actor') scope.actor = { ...scope.actor, id: 'other' };
    if (change === 'revision')
      scope.actor = { ...scope.actor, accessVersion: 'v2' };
    if (change === 'property')
      scope.propertyId = '10000000-0000-4000-8000-000000000002';
    hook.rerender();
    await act(async () => {
      pending.resolve(room);
      await submission;
    });
    expect(hook.client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(
      hook.client.getQueryData(
        propertyKeys.room(oldActor, propertyId, room.id),
      ),
    ).toBeUndefined();
    expect(hook.close).not.toHaveBeenCalled();
    expect(hook.onCreated).not.toHaveBeenCalled();
    await act(() => hook.result.current.submit(event));
    expect(roomsApi.create).toHaveBeenCalledTimes(1);
    hook.client.clear();
  },
);

test.each([
  { currentRentalAmount: '9223372036854775807 ' },
  { capacity: '02' },
  { area: '20.0' },
])(
  'equivalent numeric edit %j sends no authority or update request',
  async (change) => {
    const hook = mount({ mode: 'edit', initial: room });
    act(() =>
      hook.result.current.setValues({
        ...hook.result.current.values,
        ...change,
      }),
    );
    expect(hook.result.current.changes.changed).toBe(false);
    await act(() => hook.result.current.submit(event));
    expect(scope.authorize).not.toHaveBeenCalled();
    expect(roomsApi.update).not.toHaveBeenCalled();
    hook.client.clear();
  },
);

test('invalid numeric edit remains dirty and validates without an authority read', async () => {
  const hook = mount({ mode: 'edit', initial: room });
  act(() =>
    hook.result.current.setValues({
      ...hook.result.current.values,
      currentRentalAmount: 'invalid',
    }),
  );
  expect(hook.result.current.changes.changed).toBe(true);
  await act(() => hook.result.current.submit(event));
  expect(hook.result.current.command.errors.currentRentalAmount).toBeTruthy();
  expect(scope.authorize).not.toHaveBeenCalled();
  expect(roomsApi.update).not.toHaveBeenCalled();
  hook.client.clear();
});

test('failed active refreshes emit one committed warning without individual read toasts', async () => {
  const hook = mount();
  fill(hook);
  const keys = [
    propertyKeys.rooms(scope.actor, propertyId, {}),
    auditKeys.events(scope.actor, propertyId, {}, 'run'),
  ];
  const observers = keys.map((queryKey) => {
    hook.client.setQueryData(queryKey, {});
    const observer = new QueryObserver(hook.client, {
      queryKey,
      queryFn: async () => {
        throw { status: 503 };
      },
    });

    return observer.subscribe(() => undefined);
  });
  vi.mocked(roomsApi.detail).mockRejectedValue({ status: 503 });
  await act(() => hook.result.current.submit(event));
  expect(
    useNotifications.getState().notifications.map((item) => item.type),
  ).toEqual(['warning']);
  observers.forEach((unsubscribe) => unsubscribe());
  hook.client.clear();
});

test.each(['actor', 'property', 'revision'])(
  '%s change during authority verification prevents parent reads and write',
  async (change) => {
    const original = scope.actor;
    const pending = deferred<{
      actor: typeof original;
      access: { effectiveCapabilities: string[] };
    }>();
    scope.authorize.mockReturnValue(pending.promise);
    const hook = mount();
    fill(hook);
    let submission!: Promise<void>;
    await act(async () => {
      submission = hook.result.current.submit(event);
    });
    if (change === 'actor') scope.actor = { ...scope.actor, id: 'other' };
    if (change === 'revision')
      scope.actor = { ...scope.actor, accessVersion: 'v2' };
    if (change === 'property')
      scope.propertyId = '10000000-0000-4000-8000-000000000002';
    hook.rerender();
    await act(async () => {
      pending.resolve({
        actor: original,
        access: { effectiveCapabilities: ['property.manage'] },
      });
      await submission;
    });
    expect(getProperty).not.toHaveBeenCalled();
    expect(roomsApi.create).not.toHaveBeenCalled();
    hook.client.clear();
  },
);
