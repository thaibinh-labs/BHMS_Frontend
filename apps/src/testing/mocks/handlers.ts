import { HttpResponse, http } from 'msw';

import { fixtureActors, type FixtureRole } from '@/lib/session/fixture-actors';
import type { SignInInput } from '@/lib/session/session-contract';

let currentFixtureRole: FixtureRole | null = null;

const demoRoles: Record<string, FixtureRole> = {
  'owner@local': 'Owner',
  'manager@local': 'Manager',
  'cashier@local': 'CashierAccountant',
};

const tokensFor = (role: FixtureRole) => ({
  accessToken: `access-token-${role}`,
  refreshToken: `refresh-token-${role}`,
  tokenType: 'Bearer',
  expiresIn: 3600,
});

const authenticatedRole = (request: Request) => {
  const authorization = request.headers.get('authorization');
  return currentFixtureRole &&
    authorization === `Bearer ${tokensFor(currentFixtureRole).accessToken}`
    ? currentFixtureRole
    : null;
};

export const resetMockSession = () => {
  currentFixtureRole = null;
};

/** Mock contract mirrors the backend bearer-token endpoints for UI-only work. */
export const handlers = [
  http.get('*/api/Users/me', ({ request }) => {
    const role = authenticatedRole(request);
    return role
      ? HttpResponse.json(fixtureActors[role])
      : HttpResponse.json(
          {
            title: 'Authentication is required.',
            code: 'authentication_required',
          },
          { status: 401 },
        );
  }),
  http.post('*/api/Users/login', async ({ request }) => {
    const input = (await request.json()) as SignInInput;
    const role = demoRoles[input.email.trim().toLowerCase()];
    if (!role || input.password !== 'demo') {
      return HttpResponse.json(
        { title: 'Thông tin đăng nhập không hợp lệ.' },
        { status: 401 },
      );
    }

    currentFixtureRole = role;
    return HttpResponse.json(tokensFor(role));
  }),
  http.post('*/api/Users/refresh', async ({ request }) => {
    const body = (await request.json()) as { refreshToken?: string };
    const role = currentFixtureRole;
    return role && body.refreshToken === tokensFor(role).refreshToken
      ? HttpResponse.json(tokensFor(role))
      : HttpResponse.json(
          {
            title: 'Authentication is required.',
            code: 'authentication_required',
          },
          { status: 401 },
        );
  }),
  http.post('*/api/Users/logout', ({ request }) => {
    if (!authenticatedRole(request)) {
      return HttpResponse.json(
        {
          title: 'Authentication is required.',
          code: 'authentication_required',
        },
        { status: 401 },
      );
    }
    resetMockSession();
    return HttpResponse.json({});
  }),
];
