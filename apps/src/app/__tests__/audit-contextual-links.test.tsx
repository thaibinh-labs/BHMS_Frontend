import { act, within } from '@testing-library/react';

import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockBuildings,
  mockFloors,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
const NativeRequest = globalThis.Request;

beforeAll(() =>
  vi.stubGlobal(
    'Request',
    class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, { ...init, signal: undefined });
      }
    },
  ),
);

afterAll(() => vi.stubGlobal('Request', NativeRequest));
let unmount: (() => void) | undefined;

beforeEach(() => {
  resetAccessFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
});

const mount = async (path = '/app/audit?scope=all', account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  const { router } = view;
  unmount = view.unmount;

  return { router, user: userEvent.setup() };
};

const action = async (
  name: string,
  user: ReturnType<typeof userEvent.setup>,
) => {
  const direct = screen.queryByRole('link', { name });
  if (direct) return direct;
  await user.click(
    await screen.findByRole('button', {
      name: 'Thêm thao tác trang',
    }),
  );

  return await screen.findByRole('menuitem', { name });
};

test.each(['Property', 'Building', 'Floor'])(
  '%s history uses its intended target and returns to the source',
  async (resource) => {
    const building = mockBuildings[0].id;
    const floor = '40000000-0000-4000-8000-000000000001';
    mockFloors.push({
      id: floor,
      propertyId: P,
      buildingId: building,
      code: 'F1',
      name: 'First floor',
      displayOrder: 0,
      status: 'active',
      version: 1,
    });
    const source = `/app/properties/${P}${resource === 'Property' ? '' : `/buildings/${building}${resource === 'Floor' ? `/floors/${floor}` : ''}`}?propertyId=${P}`;
    const { user, router } = await mount(source);
    const link = await action('Lịch sử thao tác', user);
    const url = new URL(link.getAttribute('href')!, 'https://bhms.local');
    expect(url.searchParams.get('propertyId')).toBe(P);
    expect(url.searchParams.get('range')).toBe(
      resource === 'Property' ? 'recent' : 'history',
    );
    expect(url.searchParams.get('resourceType')).toBe(
      resource === 'Property' ? null : resource,
    );
    expect(url.searchParams.get('resourceId')).toBe(
      resource === 'Property'
        ? null
        : resource === 'Building'
          ? building
          : floor,
    );
    await user.click(link);
    const back = await screen.findByRole('link', {
      name: 'Quay lại tài nguyên',
    });
    expect(back).toHaveTextContent('Quay lại');
    expect(
      within(screen.getByRole('group', { name: 'Thao tác trang' })).getByRole(
        'link',
        { name: 'Quay lại tài nguyên' },
      ),
    ).toBe(back);
    expect(
      screen.queryByRole('button', { name: 'Về nhật ký chung' }),
    ).not.toBeInTheDocument();
    await user.click(back);
    await waitFor(() =>
      expect(
        router.state.location.pathname + router.state.location.search,
      ).toBe(source),
    );
  },
);

test('global User target and actor links differ, and dirty profile navigation is guarded', async () => {
  const id = fixtureActors.Manager.id;
  const { user, router } = await mount(`/app/users/${id}?scope=all`);
  const target = await action('Lịch sử về người dùng', user);
  const actor = screen.getByRole('menuitem', {
    name: 'Thao tác của người dùng',
  });
  const targetParams = new URL(
    target.getAttribute('href')!,
    'https://bhms.local',
  ).searchParams;
  const actorParams = new URL(actor.getAttribute('href')!, 'https://bhms.local')
    .searchParams;
  expect(targetParams.get('resourceType')).toBe('User');
  expect(targetParams.get('resourceId')).toBe(id);
  expect(targetParams.get('range')).toBe('history');
  expect(actorParams.get('actorId')).toBe(id);
  expect(actorParams.get('range')).toBe('recent');
  expect(actorParams.has('resourceId')).toBe(false);
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Chỉnh sửa hồ sơ' }));
  await user.type(screen.getByLabelText('Tên hiển thị'), ' draft');
  await user.click(await action('Lịch sử về người dùng', user));
  const guard = await screen.findByRole('alertdialog', {
    name: 'Bỏ thay đổi chưa lưu?',
  });
  await user.click(within(guard).getByRole('button', { name: 'Ở lại' }));
  expect(
    (screen.getByLabelText('Tên hiển thị') as HTMLInputElement).value,
  ).toContain('draft');
  await user.click(await action('Thao tác của người dùng', user));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Bỏ thay đổi',
    }),
  );
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/app/audit'),
  );
  expect(new URLSearchParams(router.state.location.search).get('actorId')).toBe(
    id,
  );
});

test.each(['local', 'shared'])(
  '%s Role history respects scope and dirty navigation',
  async (kind) => {
    const id = kind === 'local' ? fixtureIds.localRole : fixtureIds.managerRole;
    const query = kind === 'local' ? `propertyId=${P}` : 'scope=all';
    const { user, router } = await mount(`/app/access/roles/${id}?${query}`);
    const link = await action('Lịch sử vai trò', user);
    const params = new URL(link.getAttribute('href')!, 'https://bhms.local')
      .searchParams;
    expect(params.get('resourceType')).toBe('Role');
    expect(params.get('resourceId')).toBe(id);
    expect(params.get('range')).toBe('history');
    expect(params.get('propertyId')).toBe(kind === 'local' ? P : null);

    if (kind === 'local') {
      await user.keyboard('{Escape}');
      await user.click(
        screen.getByRole('switch', { name: 'Vai trò hoạt động' }),
      );
      await user.click(await action('Lịch sử vai trò', user));
      const guard = await screen.findByRole('alertdialog', {
        name: 'Bỏ thay đổi chưa lưu?',
      });
      await user.click(within(guard).getByRole('button', { name: 'Ở lại' }));
      expect(
        screen.getByRole('switch', { name: 'Vai trò hoạt động' }),
      ).not.toBeChecked();
    } else {
      await user.click(link);
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/app/audit'),
      );
    }
  },
);

test('a delegated reader sees local Role history but cannot open shared global Role history', async () => {
  const { user, router } = await mount(
    `/app/access/roles/${fixtureIds.managerRole}?propertyId=${P}`,
    'delegate',
  );
  await screen.findByRole('heading', { name: 'Manager' });
  expect(
    screen.queryByRole('link', { name: 'Lịch sử vai trò' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/app/access'),
  );
  // Navigate through the router without changing authenticated authority.
  await act(() =>
    router.navigate(
      `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`,
    ),
  );
  await action('Lịch sử vai trò', user);
});
