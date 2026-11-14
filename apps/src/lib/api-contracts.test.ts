import { CanceledError, isCancel } from 'axios';
import { http, HttpResponse } from 'msw';

import {
  propertyAccessSchema,
  roleSchema,
} from '@/features/access/api/access-contracts';
import { propertyPageSchema } from '@/features/properties/api/property-contracts';
import { translate } from '@/lib/i18n/instance';
import { fixtureActors } from '@/lib/session/fixture-actors';
import {
  fixtureIds,
  mockProperties,
  mockPropertyAccess,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';

import { createHttpClient } from './api-client';
import { integerSchema, parseContract } from './api-contracts';
import { toApiError } from './api-error';
import { retryTransientRead } from './react-query';

test('normalizes integer wire values and keeps access/role UUID revisions opaque', () => {
  const page = parseContract(propertyPageSchema, {
    items: [{ ...mockProperties[0], version: '4294967295' }],
    page: '1',
    pageSize: '20',
    totalCount: '2',
  });
  expect(page).toMatchObject({
    page: 1,
    pageSize: 20,
    totalCount: 2,
    items: [{ version: 4294967295 }],
  });
  const access = mockPropertyAccess(
    fixtureActors.Manager.id,
    fixtureIds.propertyA,
  )!;
  expect(parseContract(propertyAccessSchema, access).accessVersion).toBe(
    access.accessVersion,
  );
  expect(roleSchema.safeParse({ version: 42 }).success).toBe(false);
});

test.each(['1.5', '1e3', '', 1.5, Number.MAX_SAFE_INTEGER + 1])(
  'rejects non-integer contract value %s',
  (value) => {
    expect(integerSchema.safeParse(value).success).toBe(false);
  },
);

test('invalid response errors contain no private response body', () => {
  expect(() =>
    parseContract(propertyAccessSchema, { password: 'private-value' }),
  ).toThrowError();

  try {
    parseContract(propertyAccessSchema, { password: 'private-value' });
  } catch (error) {
    expect(error).toEqual({
      kind: 'unexpected',
      status: null,
      code: 'invalid_response',
      title: translate('common:invalidResponseData'),
      fieldErrors: {},
    });
  }
});

test.each([
  ['duplicate_resource', 'duplicate-conflict'],
  ['lifecycle_conflict', 'lifecycle-conflict'],
  ['concurrency_conflict', 'concurrency-conflict'],
  ['resource_not_found', 'not-found'],
])('maps stable code %s independently of localized title', (code, kind) => {
  expect(
    toApiError(409, {
      code,
      title: 'Renamed text',
      currentVersion: fixtureActors.Owner.accessVersion,
    }),
  ).toMatchObject({
    kind,
    code,
    currentVersion: fixtureActors.Owner.accessVersion,
  });
});

test('falls back safely for an incomplete conflict and never infers from its title', () => {
  expect(toApiError(409, { title: 'concurrency' }).kind).toBe(
    'duplicate-or-lifecycle-conflict',
  );
  expect(toApiError(404, null).kind).toBe('not-found');
});

test.each([400, 401, 403, 404, 409, 422])(
  'does not retry business/authentication failures %s',
  (status) => {
    expect(retryTransientRead(0, { status })).toBe(false);
  },
);

test('retries transient reads once, excluding cancellation and invalid contracts', () => {
  expect(retryTransientRead(0, { status: 503 })).toBe(true);
  expect(retryTransientRead(0, { status: null })).toBe(true);
  expect(retryTransientRead(1, { status: 503 })).toBe(false);
  expect(retryTransientRead(0, new CanceledError())).toBe(false);
  expect(
    retryTransientRead(0, { status: null, code: 'invalid_response' }),
  ).toBe(false);
});

test('preserves request cancellation without mapping it into ApiError', async () => {
  const controller = new AbortController();
  controller.abort();
  const error = await createHttpClient()
    .get('/canceled', { signal: controller.signal })
    .catch((cause) => cause);
  expect(isCancel(error)).toBe(true);
  expect(error).not.toHaveProperty('kind');
});

test('sends typed query parameters and PUT payloads with bearer injection', async () => {
  server.use(
    http.put('*/typed-request', async ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get('page')).toBe('2');
      expect(url.searchParams.has('search')).toBe(false);
      expect(request.headers.get('authorization')).toBe('Bearer test');

      return HttpResponse.json(await request.json());
    }),
  );
  const client = createHttpClient({ getBearerToken: async () => 'test' });
  await expect(
    client.put(
      '/typed-request',
      { version: 'opaque' },
      { params: { page: 2, search: undefined } },
    ),
  ).resolves.toEqual({ version: 'opaque' });
});
