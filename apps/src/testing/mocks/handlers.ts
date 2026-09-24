import { HttpResponse, http } from 'msw';

import { fixtureActors } from '@/lib/session/fixture-actors';
import type { BhmsRole, SignInInput } from '@/lib/session/session-contract';

let currentFixtureRole: BhmsRole | null = null;

const demoRoles: Record<string, BhmsRole> = {
  owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
};

export const resetMockSession = () => {
  currentFixtureRole = null;
};

/** Mock evidence only; matching live endpoints remain unverified. */
export const handlers = [
  http.get('*/api/v1/session/current', () =>
    HttpResponse.json(
      currentFixtureRole ? fixtureActors[currentFixtureRole] : null,
    ),
  ),
  http.post('*/api/v1/session/sign-in', async ({ request }) => {
    const input = (await request.json()) as SignInInput;
    const role = demoRoles[input.username.trim().toLowerCase()];
    if (!role || input.password !== 'demo') {
      return HttpResponse.json(
        { title: 'Thông tin đăng nhập không hợp lệ.' },
        { status: 401 },
      );
    }

    currentFixtureRole = role;
    return HttpResponse.json(fixtureActors[role]);
  }),
  http.post('*/api/v1/session/refresh', () =>
    HttpResponse.json(
      currentFixtureRole ? fixtureActors[currentFixtureRole] : null,
    ),
  ),
  http.post('*/api/v1/session/sign-out', () => {
    resetMockSession();
    return new HttpResponse(null, { status: 204 });
  }),
];
