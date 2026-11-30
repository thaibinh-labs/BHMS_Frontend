import { act } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';

import {
  P,
  event,
  historyTable,
  mount,
  page,
} from '@/app/__tests__/audit-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureActors } from '@/lib/session/fixture-actors';
import {
  auditFixtureDetails,
  auditFixtureOptions,
} from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

test.each(['masked', 'forbidden'])(
  'technical evidence resets on navigation and clears when %s',
  async (failure) => {
    const raw = `${P}:Manager:`;
    const records = auditFixtureDetails.slice(0, 3).map((detail, index) => ({
      ...detail,
      event: {
        ...detail.event,
        action: 'access.user.replace',
        outcome: 'Succeeded',
        property: null,
        resource: { ...detail.event.resource, type: 'User' },
      },
      changes: [
        { name: 'Assignments', before: raw, after: '', isRedacted: false },
      ],
      references: [
        {
          type: 'Property',
          id: P,
          propertyId: P,
          current: { code: 'P1', name: `Property ${index + 1}` },
        },
      ],
    }));
    const last = records[2];
    server.use(
      ...records.map((record) =>
        http.get(`*${apiRoutes.audit.detail(record.event.id)}`, () => {
          if (record === last) {
            return failure === 'forbidden'
              ? auditMockProblem(403, 'forbidden')
              : HttpResponse.json({
                  ...record,
                  changes: [
                    {
                      name: 'Assignments',
                      before: null,
                      after: null,
                      isRedacted: true,
                    },
                  ],
                });
          }

          return HttpResponse.json(record);
        }),
      ),
    );
    const { router, user } = await mount(
      `/app/audit/${records[0].event.id}?scope=all`,
    );
    await screen.findByText('Property 1', { exact: true });
    await user.click(screen.getByText('Chi tiết kỹ thuật'));
    expect(
      screen.getByRole('table', { name: 'Giá trị kỹ thuật của thay đổi' }),
    ).toBeVisible();
    await act(async () => {
      await router.navigate(`/app/audit/${records[1].event.id}?scope=all`);
    });
    await screen.findByText('Property 2', { exact: true });
    expect(
      screen.getByRole('table', {
        name: 'Giá trị kỹ thuật của thay đổi',
        hidden: true,
      }),
    ).not.toBeVisible();
    await user.click(screen.getByText('Chi tiết kỹ thuật'));
    expect(
      screen.getByRole('table', { name: 'Giá trị kỹ thuật của thay đổi' }),
    ).toBeVisible();
    await act(async () => {
      await router.navigate(`/app/audit/${last.event.id}?scope=all`);
    });

    if (failure === 'forbidden') {
      await screen.findByRole('button', {
        name: 'Kiểm tra lại quyền truy cập',
      });
    } else {
      await screen.findByText('Được ẩn', { exact: true });
    }

    expect(screen.queryByText('Chi tiết kỹ thuật')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Property 2', { exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Property 3', { exact: true }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(raw, { exact: true })).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        'Tên khu trọ trong phần quyền là tên hiện tại khi tra cứu.',
      ),
    ).not.toBeInTheDocument();
  },
);

test('authorization loss on refresh immediately hides cached evidence', async () => {
  let denied = false;
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () =>
      denied
        ? auditMockProblem(403, 'forbidden')
        : HttpResponse.json(page([event(1)])),
    ),
  );
  const { user } = await mount();
  await screen.findByText('Action.1');
  denied = true;
  await user.click(screen.getByRole('button', { name: 'Làm mới' }));
  await screen.findByText('Không có quyền truy cập');
  expect(screen.queryByText('Action.1')).not.toBeInTheDocument();
});

test('recovery keeps evidence hidden until authority and metadata succeed, then restarts traversal', async () => {
  let denied = false;
  const calls: string[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      calls.push('history');

      return denied
        ? auditMockProblem(403, 'forbidden')
        : HttpResponse.json(page());
    }),
  );
  const { user } = await mount();
  await historyTable();
  denied = true;
  await user.click(screen.getByRole('button', { name: 'Làm mới' }));
  const retry = await screen.findByRole('button', {
    name: 'Kiểm tra lại quyền truy cập',
  });
  let release!: () => void;
  const authority = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`*${apiRoutes.session.currentUser}`, async () => {
      calls.push('authority');
      await authority;

      return HttpResponse.json(fixtureActors.Owner);
    }),
    http.get(`*${apiRoutes.audit.filterOptions}`, () => {
      calls.push('metadata');

      return HttpResponse.json(auditFixtureOptions);
    }),
  );
  await user.click(retry);
  await waitFor(() =>
    expect(calls).toEqual(['history', 'history', 'authority']),
  );
  expect(retry).toBeDisabled();
  expect(
    screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
  ).not.toBeInTheDocument();
  denied = false;
  await act(async () => release());
  await historyTable();
  expect(calls).toEqual([
    'history',
    'history',
    'authority',
    'metadata',
    'history',
  ]);
});

test('metadata-only denial stays latched while recovery refetch clears its query error', async () => {
  const lists = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      lists();

      return HttpResponse.json(page());
    }),
    http.get(`*${apiRoutes.audit.filterOptions}`, () =>
      auditMockProblem(403, 'forbidden'),
    ),
  );
  const { user } = await mount();
  const retry = await screen.findByRole('button', {
    name: 'Kiểm tra lại quyền truy cập',
  });
  await waitFor(() => expect(lists).toHaveBeenCalledOnce());
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const metadata = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.filterOptions}`, async () => {
      metadata();
      await pending;

      return HttpResponse.json(auditFixtureOptions);
    }),
  );
  await user.click(retry);
  await waitFor(() => expect(metadata).toHaveBeenCalledOnce());
  expect(retry).toBeDisabled();
  expect(
    screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
  ).not.toBeInTheDocument();
  await act(async () => release());
  await historyTable();
  expect(lists).toHaveBeenCalledTimes(2);
});

test.each(['authority', 'metadata'])(
  'failed %s recovery keeps the investigation blocked without restarting history',
  async (failure) => {
    const lists = vi.fn();
    server.use(
      http.get(`*${apiRoutes.audit.collection}`, () => {
        lists();

        return auditMockProblem(403, 'forbidden');
      }),
    );
    const { user } = await mount();
    const retry = await screen.findByRole('button', {
      name: 'Kiểm tra lại quyền truy cập',
    });
    const metadata = vi.fn();
    const authority = vi.fn();
    server.use(
      http.get(`*${apiRoutes.session.currentUser}`, () => {
        authority();

        return failure === 'authority'
          ? auditMockProblem(503, 'unavailable')
          : HttpResponse.json(fixtureActors.Owner);
      }),
      http.get(`*${apiRoutes.audit.filterOptions}`, () => {
        metadata();

        return auditMockProblem(403, 'forbidden');
      }),
    );
    await user.click(retry);
    await waitFor(() => expect(authority).toHaveBeenCalledOnce());
    await waitFor(() => expect(retry).toBeEnabled());
    expect(metadata).toHaveBeenCalledTimes(failure === 'metadata' ? 1 : 0);
    expect(lists).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
    ).not.toBeInTheDocument();
  },
);

test('leaving Audit during authority recovery cannot restart the unmounted investigation', async () => {
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () =>
      auditMockProblem(403, 'forbidden'),
    ),
  );
  const { user, router } = await mount();
  const retry = await screen.findByRole('button', {
    name: 'Kiểm tra lại quyền truy cập',
  });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const authority = vi.fn();
  const metadata = vi.fn();
  server.use(
    http.get(`*${apiRoutes.session.currentUser}`, async () => {
      authority();
      await pending;

      return HttpResponse.json(fixtureActors.Owner);
    }),
    http.get(`*${apiRoutes.audit.filterOptions}`, () => {
      metadata();

      return HttpResponse.json(auditFixtureOptions);
    }),
  );
  await user.click(retry);
  await waitFor(() => expect(authority).toHaveBeenCalledOnce());
  await act(() => router.navigate('/app/users?scope=all'));
  await screen.findByRole('link', { name: 'Tạo người dùng' });
  await act(async () => {
    release();
    await delay(30);
  });
  expect(metadata).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe('/app/users');
});
