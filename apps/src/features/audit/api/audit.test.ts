import { http, HttpResponse } from 'msw';

import { apiRoutes } from '@/lib/api-routes';
import { fixtureIds } from '@/testing/mocks/access-fixtures';
import {
  auditFixtureDetails,
  auditFixtureOptions,
} from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { server } from '@/testing/mocks/server';

import { auditApi } from './audit';
import {
  auditDetailSchema,
  auditPageSchema,
  auditSummarySchema,
} from './audit-contracts';

const detail = auditFixtureDetails[1];
const propertyId = fixtureIds.propertyA;

const page = {
  items: [detail.event],
  hasMore: false,
  nextCursor: null,
  effectiveFromUtc: null,
  effectiveToUtc: '2026-10-22T12:00:00Z',
};

test('detail accepts neutral references and defaults older responses to an empty collection', () => {
  const older: Record<string, unknown> = { ...detail };
  delete older.references;
  expect(auditDetailSchema.parse(older).references).toEqual([]);
  const references = [
    {
      type: 'Role',
      id: '20000000-0000-4000-8000-000000000001',
      propertyId,
      current: null,
    },
  ];
  expect(auditDetailSchema.parse({ ...detail, references }).references).toEqual(
    references,
  );
  expect(
    auditDetailSchema.safeParse({
      ...detail,
      references: [{ ...references[0], id: 'invalid' }],
    }).success,
  ).toBe(false);
});

test('rejects empty or malformed expected scope before a request', async () => {
  const notFound = { kind: 'not-found', status: 404, code: 'invalid_id' };
  await expect(auditApi.list({}, { propertyId: '' })).rejects.toMatchObject(
    notFound,
  );
  await expect(
    auditApi.detail(detail.event.id, { propertyId: '' }),
  ).rejects.toMatchObject(notFound);
  await expect(
    auditApi.actors({}, { propertyId: 'invalid' }),
  ).rejects.toMatchObject(notFound);
});

test('list serializes only contract filters, normalizes exact codes, and validates selected scope', async () => {
  const requests: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      requests.push(new URL(request.url));

      return HttpResponse.json(page);
    }),
  );
  await expect(
    auditApi.list({ action: ' property.update ' }, { propertyId }),
  ).resolves.toEqual(page);
  expect(Object.fromEntries(requests[0].searchParams)).toEqual({
    Action: 'property.update',
    PropertyId: propertyId,
  });
  await expect(
    auditApi.list({ propertyId: fixtureIds.propertyB }, { propertyId }),
  ).rejects.toMatchObject({ kind: 'validation', code: 'conflicting_property' });
  expect(requests).toHaveLength(1);
});

test('continuation transmits opaque cursor once and sends no repeated filters', async () => {
  const cursor = 'token+/=%2F';
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({
        Cursor: cursor,
      });

      return HttpResponse.json(page);
    }),
  );
  await expect(auditApi.list({ cursor }, { propertyId })).resolves.toEqual(
    page,
  );
});

test.each([
  {
    ...detail,
    event: { ...detail.event, id: auditFixtureDetails[0].event.id },
  },
  {
    ...detail,
    event: {
      ...detail.event,
      property:
        fixtureIds.propertyB === null
          ? null
          : { id: fixtureIds.propertyB!, current: null },
    },
  },
  {
    ...detail,
    actorAccessSnapshot: {
      ...detail.actorAccessSnapshot,
      isRedacted: undefined,
    },
  },
  {
    ...detail,
    isBusinessReasonRedacted: true,
    businessReason: 'private reason',
  },
])(
  'rejects mismatched or unsafe detail without exposing its payload %#',
  async (response) => {
    server.use(
      http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
        HttpResponse.json(response),
      ),
    );
    const failure = await auditApi
      .detail(detail.event.id, { propertyId })
      .catch((error: unknown) => error);
    expect(failure).toMatchObject({
      code: 'invalid_response',
      fieldErrors: {},
    });
    expect(JSON.stringify(failure)).not.toContain('private reason');
  },
);

test('rejects a wrong-Property list even on cursor-only continuation', async () => {
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () =>
      HttpResponse.json({
        ...page,
        items: [
          {
            ...detail.event,
            property:
              fixtureIds.propertyB === null
                ? null
                : { id: fixtureIds.propertyB!, current: null },
          },
        ],
      }),
    ),
  );
  await expect(
    auditApi.list({ cursor: 'opaque' }, { propertyId }),
  ).rejects.toMatchObject({ code: 'invalid_response' });
});

test('actors and metadata have dedicated consumers with nullable/empty fields retained', async () => {
  server.use(
    http.get(`*${apiRoutes.audit.actors}`, ({ request }) => {
      expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({
        Search: 'An',
        Limit: '20',
        PropertyId: propertyId,
      });

      return HttpResponse.json({
        ...page,
        items: [
          {
            id: detail.event.actor.id,
            displayName: 'Nguyễn Minh An',
            isActive: false,
          },
        ],
      });
    }),
    http.get(`*${apiRoutes.audit.filterOptions}`, () =>
      HttpResponse.json(auditFixtureOptions),
    ),
    http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
      HttpResponse.json(detail),
    ),
  );
  expect(
    (await auditApi.actors({ search: ' An ', limit: 20 }, { propertyId }))
      .items[0].isActive,
  ).toBe(false);
  await expect(auditApi.filterOptions()).resolves.toEqual(auditFixtureOptions);
  await expect(
    auditApi.detail(detail.event.id, { propertyId }),
  ).resolves.toEqual(detail);
});

test.each([400, 401, 403, 404, 429, 500])(
  'preserves normalized HTTP failure %s',
  async (status) => {
    server.use(
      http.get(`*${apiRoutes.audit.collection}`, () =>
        auditMockProblem(
          status,
          status === 400 ? 'validation_failed' : 'test_failure',
          { Cursor: ['Restart'] },
        ),
      ),
    );
    await expect(auditApi.list()).rejects.toMatchObject({
      status,
      fieldErrors: { Cursor: ['Restart'] },
    });
  },
);

test('aborted reads retain cancellation semantics', async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(
    auditApi.list({}, { signal: controller.signal }),
  ).rejects.toMatchObject({ code: 'ERR_CANCELED' });
});

test('response schemas distinguish redaction, absence, and inconsistent cursor pages', () => {
  const redacted = auditFixtureDetails[4];
  expect(auditDetailSchema.parse(redacted)).toEqual(redacted);
  expect(
    auditDetailSchema.safeParse({
      ...redacted,
      changes: [
        { name: 'Hidden', before: 'leak', after: null, isRedacted: true },
      ],
    }).success,
  ).toBe(false);
  expect(
    auditDetailSchema.parse({
      ...detail,
      businessReason: null,
      isBusinessReasonRedacted: false,
    }).businessReason,
  ).toBeNull();
  expect(
    auditPageSchema(auditSummarySchema).safeParse({ ...page, hasMore: true })
      .success,
  ).toBe(false);
});

test.each(['  Nguyễn An  ', null])(
  'list and detail retain current actor name %s, in nested identities',
  async (actorDisplayName) => {
    const event = {
      ...detail.event,
      actor: { ...detail.event.actor, currentDisplayName: actorDisplayName },
    };
    server.use(
      http.get(`*${apiRoutes.audit.collection}`, () =>
        HttpResponse.json({ ...page, items: [event] }),
      ),
      http.get(`*${apiRoutes.audit.detail(event.id)}`, () =>
        HttpResponse.json({ ...detail, event }),
      ),
    );
    const list = await auditApi.list({}, { propertyId });
    const result = await auditApi.detail(event.id, { propertyId });
    expect(list.items[0].actor.currentDisplayName).toBe(actorDisplayName);
    expect(result.event.actor.currentDisplayName).toBe(actorDisplayName);
    expect(Object.hasOwn(result.event, 'actorDisplayName')).toBe(false);
  },
);

test('malformed actor names reject list and detail without attaching private payloads', async () => {
  const event = {
    ...detail.event,
    actor: {
      ...detail.event.actor,
      currentDisplayName: { private: 'invalid name' },
    },
  };
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () =>
      HttpResponse.json({ ...page, items: [event] }),
    ),
    http.get(`*${apiRoutes.audit.detail(event.id)}`, () =>
      HttpResponse.json({ ...detail, event }),
    ),
  );
  await expect(auditApi.list({}, { propertyId })).rejects.toMatchObject({
    code: 'invalid_response',
  });
  await expect(auditApi.detail(event.id, { propertyId })).rejects.toMatchObject(
    {
      code: 'invalid_response',
    },
  );
});

test('nested identities are required and unavailable Property labels retain the event scope', () => {
  const event = {
    ...detail.event,
    property: { id: propertyId, current: null },
  };
  expect(auditSummarySchema.parse(event).property).toEqual({
    id: propertyId,
    current: null,
  });
  expect(
    auditSummarySchema.safeParse({ ...event, actor: undefined }).success,
  ).toBe(false);
  expect(
    auditSummarySchema.safeParse({ ...event, resource: undefined }).success,
  ).toBe(false);
  expect(
    auditSummarySchema.safeParse({ ...event, property: undefined }).success,
  ).toBe(false);
  expect(
    auditSummarySchema.safeParse({
      ...event,
      actor: { ...event.actor, currentDisplayName: undefined },
    }).success,
  ).toBe(false);
  expect(
    auditSummarySchema.parse({
      ...event,
      actor: { kind: 'System', id: null, currentDisplayName: null },
      resource: {
        type: 'HistoricalResource',
        id: null,
        reference: null,
        current: null,
      },
      property: null,
    }).property,
  ).toBeNull();
});
