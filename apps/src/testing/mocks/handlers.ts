import { HttpResponse, http } from 'msw';

import { apiRoutes } from '@/lib/api-routes';
import { type FixtureRole } from '@/lib/session/fixture-actors';
import type { SignInInput } from '@/lib/session/session-contract';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';
import { createAccessHandlers } from './access-handlers';
import { createAuditHandlers } from './audit-handlers';
import { createBillingHandlers } from './billing-handlers';
import { createContractHandlers } from './contract-handlers';
import { createFinancialReportHandlers } from './financial-report-handlers';
import { createInvoiceHandlers } from './invoice-handlers';
import { createPropertyHandlers } from './property-handlers';
import { createReportHandlers } from './report-handlers';
import { createRoomHandlers } from './room-handlers';
import { createSearchHandlers } from './search-handlers';
import { createTenantHandlers } from './tenant-handlers';
import { createUserHandlers } from './user-handlers';

let currentFixtureRole: FixtureRole | null = null;
let sessionRevision: string | null = null;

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
    fixtureActor(currentFixtureRole).isActive &&
    sessionRevision === fixtureActor(currentFixtureRole).accessVersion &&
    authorization === `Bearer ${tokensFor(currentFixtureRole).accessToken}`
    ? currentFixtureRole
    : null;
};

export const resetMockSession = () => {
  currentFixtureRole = null;
  sessionRevision = null;
};

/** Mock contract mirrors the backend bearer-token endpoints for UI-only work. */
export const handlers = [
  http.get(`*${apiRoutes.session.currentUser}`, ({ request }) => {
    const role = authenticatedRole(request);

    return role
      ? HttpResponse.json(fixtureActor(role))
      : HttpResponse.json(
          {
            title: 'Authentication is required.',
            code: 'authentication_required',
          },
          { status: 401 },
        );
  }),
  http.post(`*${apiRoutes.session.login}`, async ({ request }) => {
    const input = (await request.json()) as SignInInput;
    const role = demoRoles[input.email.trim().toLowerCase()];

    if (!role || !fixtureActor(role).isActive || input.password !== 'demo') {
      return HttpResponse.json(
        { title: 'Thông tin đăng nhập không hợp lệ.' },
        { status: 401 },
      );
    }

    currentFixtureRole = role;
    sessionRevision = fixtureActor(role).accessVersion;

    return HttpResponse.json(tokensFor(role));
  }),
  http.post(`*${apiRoutes.session.refresh}`, async ({ request }) => {
    const body = (await request.json()) as { refreshToken?: string };
    const role = currentFixtureRole;

    return role &&
      sessionRevision === fixtureActor(role).accessVersion &&
      body.refreshToken === tokensFor(role).refreshToken
      ? HttpResponse.json(tokensFor(role))
      : HttpResponse.json(
          {
            title: 'Authentication is required.',
            code: 'authentication_required',
          },
          { status: 401 },
        );
  }),
  http.post(`*${apiRoutes.session.logout}`, ({ request }) => {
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
  ...createAccessHandlers(authenticatedRole),
  ...createAuditHandlers((request) => {
    const role = authenticatedRole(request);
    if (!role) return null;
    const actor = fixtureActor(role);

    return {
      id: actor.id,
      accessVersion: actor.accessVersion,
      hasGlobalAccess:
        actor.hasGlobalPropertyAccess &&
        actor.globalCapabilities.includes('audit.read'),
      propertyIds: mockProperties
        .filter((property) =>
          mockPropertyAccess(
            actor.id,
            property.id,
          )?.effectiveCapabilities.includes('audit.read'),
        )
        .map((property) => property.id),
    };
  }),
  ...createPropertyHandlers(authenticatedRole),
  ...createRoomHandlers(authenticatedRole),
  ...createTenantHandlers(authenticatedRole),
  ...createContractHandlers(authenticatedRole),
  ...createBillingHandlers(authenticatedRole),
  ...createInvoiceHandlers(authenticatedRole),
  ...createReportHandlers(authenticatedRole),
  ...createFinancialReportHandlers(authenticatedRole),
  ...createSearchHandlers(authenticatedRole),
  ...createUserHandlers(authenticatedRole, (userId) => {
    if (currentFixtureRole && fixtureActor(currentFixtureRole).id === userId) {
      sessionRevision = fixtureActor(currentFixtureRole).accessVersion;
    }
  }),
];
