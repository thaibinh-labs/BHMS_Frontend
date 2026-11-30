// Shared setup for the Room workspace page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { createMemoryRouter, RouterProvider } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  resetAccessFixtures,
  mockBuildings,
  mockFloors,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { render } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const roomId = '123e4567-e89b-42d3-a456-426614174001';

export const room = {
  id: roomId,
  propertyId: fixtureIds.propertyA,
  buildingId: null,
  floorId: null,
  code: '101',
  typeLabel: 'Standard',
  area: null,
  currentRentalAmount: '9223372036854775807',
  capacity: 2,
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

setupWorkflowTests();

beforeEach(() => {
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => tokenStore.clear());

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
        children: [{ path: 'properties/*', element: <PropertiesRoute /> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);

  return router;
};

export const propertyUrl = `/app/properties/${fixtureIds.propertyA}?propertyId=${fixtureIds.propertyA}`;

export const floorId = '40000000-0000-4000-8000-000000000001';

export const addFloor = () => {
  const building = mockBuildings[0];
  mockFloors.push({
    id: floorId,
    propertyId: building.propertyId,
    buildingId: building.id,
    code: 'F1',
    name: 'Upper floor',
    status: 'active',
    version: 1,
    displayOrder: 1,
  });

  return building;
};
