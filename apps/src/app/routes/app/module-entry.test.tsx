import { createMemoryRouter, RouterProvider } from 'react-router';

import { appRouteCatalog, canViewAppRoute } from '@/app/route-catalog';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';
import { view as render, screen } from '@/testing/test-utils';

import ModuleEntryRoute, { AppRouteGuard } from './module-entry';

test('renders unavailable and forbidden routes as intentional states', () => {
  const route = appRouteCatalog[0];
  const { rerender } = render(<AppRouteGuard route={route} />);

  expect(screen.getByText('Chưa sẵn sàng')).toBeInTheDocument();

  rerender(<AppRouteGuard isAllowed={false} route={route} />);

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Không có quyền truy cập',
  );
});

test.each(appRouteCatalog)(
  'staff direct route $href follows the navigation policy',
  async (route) => {
    const actor = fixtureActors.Manager;
    const router = createMemoryRouter(
      [
        {
          path: route.href,
          element: <ModuleEntryRoute />,
          handle: { routeId: route.id },
        },
      ],
      { initialEntries: [route.href] },
    );
    render(
      <SessionProvider port={createFixtureSessionPort(actor)}>
        <RouterProvider router={router} />
      </SessionProvider>,
    );

    if (route.authorization === 'placeholder') {
      expect(await screen.findByText('Chưa sẵn sàng')).toBeInTheDocument();
      expect(
        screen.queryByText('Không có quyền truy cập'),
      ).not.toBeInTheDocument();
    } else if (route.authorization === 'collection') {
      expect(
        await screen.findByText('Khu trọ và phòng', { selector: 'h1' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText('Không có quyền truy cập'),
      ).not.toBeInTheDocument();
    } else {
      expect(
        await screen.findByText('Không có quyền truy cập'),
      ).toBeInTheDocument();
      expect(screen.queryByText('Chưa sẵn sàng')).not.toBeInTheDocument();
    }
  },
);

test('placeholder access is limited to active accounts and does not release features', () => {
  const route = appRouteCatalog[0];
  expect(canViewAppRoute(null, route)).toBe(false);
  expect(
    canViewAppRoute({ ...fixtureActors.Manager, isActive: false }, route),
  ).toBe(false);
  expect(
    canViewAppRoute(fixtureActors.Manager, {
      ...route,
      availability: 'available',
    }),
  ).toBe(false);
});

test('global administration requires a global capability rather than the global Property flag', () => {
  const route = appRouteCatalog.find((candidate) => candidate.id === 'users')!;
  expect(canViewAppRoute(fixtureActors.Owner, route)).toBe(true);
  expect(
    canViewAppRoute(
      { ...fixtureActors.Manager, hasGlobalPropertyAccess: true },
      route,
    ),
  ).toBe(false);
  expect(
    canViewAppRoute(
      { ...fixtureActors.Manager, globalCapabilities: ['access.users.manage'] },
      route,
    ),
  ).toBe(false);
});
