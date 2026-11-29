// Shared setup for the Building and Floor page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, createMemoryRouter } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { useNotifications } from '@/components/ui/notifications';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { apiRoutes } from '@/lib/api-routes';
import {
  usePropertyContext,
  type PropertyContextValue,
} from '@/lib/property-context';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockBuildings,
  mockFloors,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { render, screen, userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

setupWorkflowTests();

beforeEach(() => {
  useNotifications.setState(useNotifications.getInitialState(), true);
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
});

export let unmountCurrent: (() => void) | undefined;

afterEach(() => {
  unmountCurrent?.();
  tokenStore.clear();
});

export let capturedClient: QueryClient;

export let capturedAuthority: PropertyContextValue;

export let capturedCommand: ReturnType<typeof usePropertyCommand>;

export const Capture = () => {
  capturedAuthority = usePropertyContext();
  capturedCommand = usePropertyCommand({ authority: 'property-manage' });
  capturedClient = useQueryClient();

  return <PropertiesRoute />;
};

export const mount = async (path: string, role = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${role}@local`,
    password: 'demo',
  });
  const router = createMemoryRouter(
    [
      {
        path: '/app',
        element: <AppRoot />,
        children: [{ path: 'properties/*', element: <Capture /> }],
      },
    ],
    { initialEntries: [path] },
  );
  unmountCurrent = render(<RouterProvider router={router} />).unmount;

  return router;
};

export const p = fixtureIds.propertyA;

export const buildingPath = () =>
  `/app/properties/${p}/buildings/${mockBuildings[0].id}?propertyId=${p}`;

export const floorPath = () =>
  `${buildingPath().split('?')[0]}/floors/${mockFloors[0].id}?propertyId=${p}`;

export const seed = () =>
  mockFloors.push({
    id: crypto.randomUUID(),
    propertyId: p,
    buildingId: mockBuildings[0].id,
    code: 'F1',
    name: 'First floor',
    displayOrder: 0,
    status: 'active',
    version: 1,
  });

export const edit = async (kind: 'tòa nhà' | 'tầng') => {
  await userEvent.click(
    await screen.findByRole('button', { name: `Chỉnh sửa ${kind}` }),
  );

  return await screen.findByRole('dialog');
};

export const createCases = [
  {
    noun: 'khu trọ',
    path: '/app/properties',
    collection: () => apiRoutes.properties.collection,
  },
  {
    noun: 'tòa nhà',
    path: `/app/properties/${p}?propertyId=${p}&tab=structure`,
    collection: () => apiRoutes.buildings.collection(p),
  },
  {
    noun: 'tầng',
    path: buildingPath(),
    collection: () => apiRoutes.floors.collection(p, mockBuildings[0].id),
  },
];
