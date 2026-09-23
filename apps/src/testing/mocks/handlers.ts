import { HttpResponse, http } from 'msw';

import { fixtureActors } from '@/lib/session/fixture-actors';
import type { BhmsRole } from '@/lib/session/session-contract';

const fixtureActorFor = (request: Request) => {
  const role = request.headers.get('x-bhms-fixture-actor') as BhmsRole | null;
  return fixtureActors[role ?? 'Owner'];
};

/** Mock evidence only; matching live endpoints remain unverified. */
export const handlers = [
  http.get('*/api/v1/session/current', ({ request }) =>
    HttpResponse.json(fixtureActorFor(request)),
  ),
  http.post('*/api/v1/session/sign-in', ({ request }) =>
    HttpResponse.json(fixtureActorFor(request)),
  ),
  http.post('*/api/v1/session/refresh', ({ request }) =>
    HttpResponse.json(fixtureActorFor(request)),
  ),
  http.post(
    '*/api/v1/session/sign-out',
    () => new HttpResponse(null, { status: 204 }),
  ),
];
