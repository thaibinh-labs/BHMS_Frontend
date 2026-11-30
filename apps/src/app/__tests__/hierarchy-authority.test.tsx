import { act, fireEvent, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import {
  buildingPath,
  capturedAuthority,
  capturedCommand,
  edit,
  floorPath,
  mount,
  p,
  seed,
} from '@/app/__tests__/hierarchy-harness';
import { apiRoutes } from '@/lib/api-routes';
import {
  fixtureActor,
  fixtureIds,
  mockBuildings,
  mockFloors,
  mockProperties,
  mockPropertyAccess,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

test('stable scoped authorization reads the actor once and invalid/no-op submits read neither authority nor write', async () => {
  await mount(buildingPath());
  const dialog = within(await edit('tòa nhà'));
  const reads = vi.fn();

  const observe = ({ request }: { request: Request }) => {
    if (new URL(request.url).pathname === apiRoutes.session.currentUser)
      reads();
  };

  server.events.on('request:start', observe);

  try {
    fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
    expect(reads).not.toHaveBeenCalled();
    await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
    fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
    expect(reads).not.toHaveBeenCalled();
    await act(async () => {
      await capturedCommand.authorize();
    });
    expect(reads).toHaveBeenCalledTimes(1);
  } finally {
    server.events.removeListener('request:start', observe);
  }
});

test('pending authority rejects a Property switch without adopting the old scope error', async () => {
  const router = await mount(buildingPath());
  await waitFor(() => expect(capturedAuthority.status).toBe('ready'));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const entered = vi.fn();
  server.use(
    http.get(`*${apiRoutes.properties.access(p)}`, async () => {
      entered();
      await gate;

      return HttpResponse.json(mockPropertyAccess(fixtureActor('Owner').id, p));
    }),
  );
  let pending!: Promise<unknown>;
  act(() => {
    pending = capturedAuthority.revalidateAuthority().then(
      () => ({ rejected: false }),
      () => ({ rejected: true }),
    );
  });
  await waitFor(() => expect(entered).toHaveBeenCalled());
  await act(async () => {
    await router.navigate(`/app/properties/${fixtureIds.propertyB}`);
  });
  await act(async () => {
    release();
    expect(await pending).toEqual({ rejected: true });
  });
  expect(capturedAuthority.selection).toEqual({
    kind: 'property',
    propertyId: fixtureIds.propertyB,
  });
  expect(capturedAuthority.error).toBeNull();
});

test('mismatched fresh access revision rejects authority and cannot enable a command', async () => {
  await mount(buildingPath());
  await waitFor(() => expect(capturedAuthority.status).toBe('ready'));
  server.use(
    http.get(`*${apiRoutes.properties.access(p)}`, () =>
      HttpResponse.json({
        ...mockPropertyAccess(fixtureActor('Owner').id, p),
        accessVersion: crypto.randomUUID(),
      }),
    ),
  );
  await act(async () => {
    await expect(capturedAuthority.revalidateAuthority()).rejects.toThrow(
      'authority changed',
    );
  });
  expect(capturedAuthority.can('property.manage')).toBe(false);
});

test.each([
  'property-detail',
  'building-create',
  'building-detail',
  'floor-create',
  'floor-detail',
] as const)(
  '%s deep link canonicalizes scope and renders the path target',
  async (target) => {
    seed();
    const building = mockBuildings[0];
    const floor = mockFloors[0];
    const surfaces = {
      'property-detail': {
        path: `/app/properties/${p}`,
        title: `${mockProperties[0].code} · ${mockProperties[0].name}`,
      },
      'building-create': {
        path: `/app/properties/${p}/buildings/new`,
        title: 'Tạo tòa nhà',
      },
      'building-detail': {
        path: buildingPath().split('?')[0],
        title: `${building.code} · ${building.name}`,
      },
      'floor-create': {
        path: `${buildingPath().split('?')[0]}/floors/new`,
        title: 'Tạo tầng',
      },
      'floor-detail': {
        path: floorPath().split('?')[0],
        title: `${floor.code} · ${floor.name}`,
      },
    };
    const { path, title } = surfaces[target];
    const router = await mount(path);
    await screen.findByRole('heading', { level: 1, name: title });
    expect(router.state.location.pathname).toBe(path);
    expect(router.state.location.search).toBe(`?propertyId=${p}`);
    expect(capturedAuthority.selection).toEqual({
      kind: 'property',
      propertyId: p,
    });
  },
);
