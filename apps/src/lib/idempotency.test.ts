import { HttpResponse, http } from 'msw';

import { server } from '@/testing/mocks/server';

import { sendCreate } from './idempotency';

const keys: (string | null)[] = [];

const respondWith = (...statuses: number[]) => {
  keys.length = 0;
  server.use(
    http.post('*/idempotent-create', ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'));
      const status = statuses.shift() ?? 201;

      return status === 201
        ? HttpResponse.json({ id: 'created' }, { status })
        : HttpResponse.json(
            { code: status === 409 ? 'duplicate_resource' : undefined },
            { status },
          );
    }),
  );
};

test('retrying the same body after an unknown outcome reuses the key', async () => {
  respondWith(503, 201);

  await expect(
    sendCreate('/idempotent-create', { code: 'A' }),
  ).rejects.toMatchObject({
    status: 503,
  });
  await sendCreate('/idempotent-create', { code: 'A' });

  expect(keys).toHaveLength(2);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
});

test('a new intent after success or a definite failure gets a new key', async () => {
  respondWith(201, 409, 201);

  await sendCreate('/idempotent-create', { code: 'B' });
  await expect(
    sendCreate('/idempotent-create', { code: 'B' }),
  ).rejects.toMatchObject({
    status: 409,
  });
  await sendCreate('/idempotent-create', { code: 'B' });

  expect(new Set(keys).size).toBe(3);
});

test('a different body never shares a pending key', async () => {
  respondWith(503, 201);

  await expect(
    sendCreate('/idempotent-create', { code: 'C' }),
  ).rejects.toBeTruthy();
  await sendCreate('/idempotent-create', { code: 'D' });

  expect(keys[1]).not.toBe(keys[0]);
});
