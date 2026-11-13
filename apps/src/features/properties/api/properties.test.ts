import { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';

import { getPropertyAccess } from '@/features/access/authority-reads';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { translate } from '@/lib/i18n/instance';
import { fixtureActors } from '@/lib/session/fixture-actors';
import {
  fixtureIds,
  mockPropertyAccess,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';

const actor = fixtureActors.Delegate;
const propertyId = fixtureIds.propertyA;
const access = mockPropertyAccess(actor.id, propertyId)!;

test('validates the requested Property identity before returning access data', async () => {
  server.use(
    http.get(`*/api/v1/properties/${propertyId}/access`, () =>
      HttpResponse.json(access),
    ),
  );
  await expect(getPropertyAccess(propertyId)).resolves.toEqual(access);
});

test('wrong Property access never replaces a valid cached document or exposes the response', async () => {
  server.use(
    http.get(`*/api/v1/properties/${propertyId}/access`, () =>
      HttpResponse.json({ ...access, propertyId: fixtureIds.propertyB }),
    ),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  const queryKey = propertyKeys.access(actor, propertyId);
  client.setQueryData(queryKey, access);

  try {
    await expect(
      client.fetchQuery({
        queryKey,
        queryFn: ({ signal }) => getPropertyAccess(propertyId, signal),
        staleTime: 0,
      }),
    ).rejects.toEqual({
      kind: 'unexpected',
      status: null,
      code: 'invalid_response',
      title: translate('common:invalidResponseData'),
      fieldErrors: {},
    });
    expect(client.getQueryData(queryKey)).toEqual(access);
  } finally {
    client.clear();
  }
});
