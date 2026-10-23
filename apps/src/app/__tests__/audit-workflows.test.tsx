import { act, fireEvent, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';

import { apiRoutes } from '@/lib/api-routes';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockAccess,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  auditFixtureDetails,
  auditFixtureNow,
  auditFixtureOptions,
} from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
const NativeRequest = globalThis.Request;
beforeAll(() =>
  vi.stubGlobal(
    'Request',
    class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, { ...init, signal: undefined });
      }
    },
  ),
);
afterAll(() => vi.stubGlobal('Request', NativeRequest));
let unmount: (() => void) | undefined;
beforeEach(() => {
  resetAccessFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});
afterEach(() => {
  unmount?.();
  tokenStore.clear();
});
const mount = async (path = '/app/audit?scope=all', account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  const { router } = view;
  unmount = view.unmount;
  return { router, user: userEvent.setup() };
};
const page = (
  items = [auditFixtureDetails[1].event],
  nextCursor: string | null = null,
) => ({
  items,
  hasMore: nextCursor !== null,
  nextCursor,
  effectiveFromUtc: '2026-10-15T12:00:00Z',
  effectiveToUtc: auditFixtureNow,
});
const event = (number: number, propertyId: string | null = null) => ({
  ...auditFixtureDetails[1].event,
  id: `70000000-0000-4000-8000-${String(number).padStart(12, '0')}`,
  action: `Action.${number}`,
  propertyId,
});
const historyTable = () =>
  screen.findByRole('table', { name: 'Lịch sử thao tác' });

const selectAudit = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
};
const enterCode = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  value: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.type(
    screen.getByRole('combobox', {
      name: `Tìm ${label.toLocaleLowerCase('vi-VN')}`,
    }),
    value,
  );
  await user.click(screen.getByRole('option', { name: value }));
};

test('prepares filters locally, applies one committed search, removes chips, and restores URL filters with Back', async () => {
  const calls: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      calls.push(new URL(request.url));
      return HttpResponse.json(page());
    }),
  );
  const { user, router } = await mount();
  await historyTable();
  await enterCode(user, 'Hành động', 'Historical.CustomAction');
  await selectAudit(user, 'Kết quả', 'Bị từ chối');
  expect(calls).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await waitFor(() => expect(calls).toHaveLength(2));
  expect(calls[1].searchParams.get('Action')).toBe('Historical.CustomAction');
  expect(calls[1].searchParams.get('Outcome')).toBe('Denied');
  await user.click(screen.getByRole('button', { name: /Xóa Hành động/ }));
  await waitFor(() => expect(calls).toHaveLength(3));
  expect(screen.getByRole('button', { name: /Xóa Kết quả/ })).toHaveFocus();
  expect(calls[2].searchParams.has('Action')).toBe(false);
  await act(() => router.navigate(-1));
  await waitFor(() =>
    expect(screen.getByLabelText('Hành động')).toHaveTextContent(
      'Historical.CustomAction',
    ),
  );
});

test('validates custom dates and resource dependencies before requests, with inline focus', async () => {
  const calls = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      calls();
      return HttpResponse.json(page());
    }),
  );
  const { user } = await mount();
  await historyTable();
  await selectAudit(user, 'Khoảng thời gian', 'Khoảng tùy chọn');
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  expect(calls).toHaveBeenCalledTimes(1);
  await waitFor(() =>
    expect(screen.getByLabelText('Từ thời điểm')).toHaveFocus(),
  );
  await selectAudit(user, 'Khoảng thời gian', '7 ngày gần đây');
  await user.click(screen.getByText('Bộ lọc nâng cao'));
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  await user.type(screen.getByLabelText('ID tài nguyên'), P);
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Loại tài nguyên')).toHaveFocus(),
  );
  expect(calls).toHaveBeenCalledTimes(1);
});

test('cursor Next is cursor-only; Previous reuses visited rows and Refresh discards traversal', async () => {
  const calls: URL[] = [];
  const first = Array.from({ length: 25 }, (_, index) => event(index + 1));
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      const url = new URL(request.url);
      calls.push(url);
      return HttpResponse.json(
        url.searchParams.has('Cursor')
          ? page([event(26)])
          : page(first, 'opaque+/=%'),
      );
    }),
  );
  const { user } = await mount('/app/audit?scope=all&limit=25');
  await historyTable();
  await user.click(screen.getByRole('button', { name: 'Tiếp' }));
  await screen.findByText('Action.26');
  expect(Object.fromEntries(calls[1].searchParams)).toEqual({
    Cursor: 'opaque+/=%',
  });
  await user.click(screen.getByRole('button', { name: 'Trước' }));
  await screen.findByText('Action.1');
  expect(calls).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: 'Làm mới nhật ký' }));
  await waitFor(() => expect(calls).toHaveLength(3));
  expect(calls[2].searchParams.has('Cursor')).toBe(false);
  expect(screen.getByRole('button', { name: 'Trước' })).toBeDisabled();
});

test('stale cursor has a persistent restart action that retains filters without looping', async () => {
  const calls: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      const url = new URL(request.url);
      calls.push(url);
      return url.searchParams.has('Cursor')
        ? auditMockProblem(400, 'validation_failed', { Cursor: ['Expired'] })
        : HttpResponse.json(page([event(1)], 'expired'));
    }),
  );
  const { user } = await mount('/app/audit?scope=all&outcome=Denied');
  await historyTable();
  await user.click(screen.getByRole('button', { name: 'Tiếp' }));
  await user.click(
    await screen.findByRole('button', { name: 'Bắt đầu lại tra cứu' }),
  );
  await waitFor(() => expect(calls).toHaveLength(3));
  expect(calls[2].searchParams.get('Outcome')).toBe('Denied');
  expect(calls[2].searchParams.has('Cursor')).toBe(false);
});

test('metadata failure keeps history and other filters usable without exact-code entry', async () => {
  server.use(
    http.get(`*${apiRoutes.audit.filterOptions}`, () =>
      auditMockProblem(500, 'unexpected'),
    ),
  );
  const { user } = await mount();
  await historyTable();
  await screen.findByRole('button', { name: 'Tải lại gợi ý' });
  expect(
    screen.queryByRole('button', { name: 'Nhập mã chính xác' }),
  ).not.toBeInTheDocument();
  await selectAudit(user, 'Kết quả', 'Thành công');
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await historyTable();
});

test('audit-only staff searches inactive actors with debounce and no administration User requests', async () => {
  mockRoles.find((role) => role.id === fixtureIds.managerRole)!.capabilities = [
    'property.read',
    'audit.read',
  ];
  mockAccess[fixtureActors.Delegate.id].assignments[0].extraCapabilities = [];
  const forbiddenUsers = vi.fn();
  const searches: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.users.collection}`, () => {
      forbiddenUsers();
      return auditMockProblem(403, 'forbidden');
    }),
    http.get(`*${apiRoutes.audit.actors}`, ({ request }) => {
      searches.push(new URL(request.url));
      return HttpResponse.json({
        ...page(),
        items: [
          {
            id: fixtureActors.Owner.id,
            displayName: 'Nguyễn Minh An',
            isActive: false,
          },
        ],
      });
    }),
  );
  const { user } = await mount(`/app/audit?propertyId=${P}`, 'delegate');
  await historyTable();
  expect(searches).toHaveLength(0);
  await user.click(
    screen.getByRole('button', { name: 'Tác nhân Chọn tác nhân' }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Tìm tác nhân nhật ký',
  });
  await within(dialog).findByRole('button', {
    name: 'Nguyễn Minh An (Ngưng hoạt động)',
  });
  await user.type(
    within(dialog).getByLabelText('Tìm tác nhân theo tên'),
    'Minh',
  );
  await waitFor(() =>
    expect(searches.at(-1)?.searchParams.get('Search')).toBe('Minh'),
  );
  expect(searches).toHaveLength(2);
  expect(searches[1].searchParams.get('PropertyId')).toBe(P);
  expect(searches[1].searchParams.get('FromUtc')).toBe('2026-10-15T12:00:00Z');
  expect(searches[1].searchParams.get('ToUtc')).toBe(auditFixtureNow);
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Nguyễn Minh An (Ngưng hoạt động)',
    }),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Tác nhân Nguyễn Minh An' }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await historyTable();
  expect(forbiddenUsers).not.toHaveBeenCalled();
});

test('Property switching drops filters/event/return state and late global evidence cannot replace selected results', async () => {
  let release!: () => void;
  const old = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, async ({ request }) => {
      if (!new URL(request.url).searchParams.has('PropertyId')) {
        await old;
        return HttpResponse.json(page([event(99)]));
      }
      return HttpResponse.json(page([event(1, P)]));
    }),
  );
  const { user, router } = await mount(
    '/app/audit?scope=all&action=Old.Action&eventId=50000000-0000-4000-8000-000000000001',
  );
  await user.click(
    await screen.findByRole('link', { name: 'Quay lại danh sách' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await user.click(
    await screen.findByRole('combobox', { name: /Phạm vi khu trọ:/ }),
  );
  await user.click(
    await screen.findByRole('option', { name: /Khu trọ An Bình/ }),
  );
  await screen.findByText('Action.1');
  expect(router.state.location.search).toBe(`?propertyId=${P}`);
  await act(async () => {
    release();
    await delay(20);
  });
  expect(screen.queryByText('Action.99')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Hành động')).toHaveTextContent('Tất cả');
});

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
  await user.click(screen.getByRole('button', { name: 'Làm mới nhật ký' }));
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
  await user.click(screen.getByRole('button', { name: 'Làm mới nhật ký' }));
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

test('actor pagination recovers stale cursors without hiding the history list', async () => {
  let restart = false;
  const inactive = {
    id: fixtureActors.Owner.id,
    displayName: 'Trần Minh An',
    isActive: false,
  };
  const actorCalls: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.actors}`, ({ request }) => {
      const url = new URL(request.url);
      actorCalls.push(url);
      if (url.searchParams.has('Cursor'))
        return auditMockProblem(400, 'validation_failed', {
          Cursor: ['Expired'],
        });
      return HttpResponse.json({
        ...page(),
        items: [inactive],
        hasMore: !restart,
        nextCursor: restart ? null : 'expired-actors',
      });
    }),
  );
  const { user } = await mount();
  await historyTable();
  await user.click(
    screen.getByRole('button', { name: 'Tác nhân Chọn tác nhân' }),
  );
  await user.click(
    await screen.findByRole('button', { name: 'Thêm tác nhân' }),
  );
  const retry = await screen.findByRole('button', { name: 'Tìm lại từ đầu' });
  expect(await historyTable()).toBeInTheDocument();
  restart = true;
  await user.click(retry);
  await screen.findByRole('button', { name: 'Trần Minh An (Ngưng hoạt động)' });
  expect(actorCalls).toHaveLength(3);
  expect(actorCalls[2].searchParams.has('Cursor')).toBe(false);
});

test('actor lookup authorization failure hides all evidence in the current investigation', async () => {
  server.use(
    http.get(`*${apiRoutes.audit.actors}`, () =>
      auditMockProblem(403, 'forbidden'),
    ),
  );
  const { user } = await mount();
  await historyTable();
  await user.click(
    screen.getByRole('button', { name: 'Tác nhân Chọn tác nhân' }),
  );
  await screen.findByText('Không có quyền truy cập');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('custom range serializes Vietnam offsets and switching to System clears a selected actor ID', async () => {
  const calls: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      calls.push(new URL(request.url));
      return HttpResponse.json(page());
    }),
  );
  const { user } = await mount(
    `/app/audit?scope=all&actorId=${fixtureActors.Owner.id}&actorKind=User`,
  );
  await historyTable();
  await selectAudit(user, 'Khoảng thời gian', 'Khoảng tùy chọn');
  fireEvent.change(screen.getByLabelText('Từ thời điểm'), {
    target: { value: '2026-10-20T07:00' },
  });
  fireEvent.change(screen.getByLabelText('Đến trước thời điểm'), {
    target: { value: '2026-10-21T07:00' },
  });
  await user.click(screen.getByText('Bộ lọc nâng cao'));
  await selectAudit(user, 'Loại tác nhân', 'Hệ thống');
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  expect(screen.getByLabelText('ID tác nhân chính xác')).toHaveValue('');
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await waitFor(() => expect(calls).toHaveLength(2));
  expect(calls[1].searchParams.get('FromUtc')).toBe(
    '2026-10-20T07:00:00+07:00',
  );
  expect(calls[1].searchParams.has('ActorId')).toBe(false);
  expect(calls[1].searchParams.get('ActorKind')).toBe('System');
});

test('invalid Audit URL does not request history until its explicit recovery', async () => {
  const calls = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      calls();
      return HttpResponse.json(page());
    }),
  );
  const { user } = await mount('/app/audit?scope=all&resourceId=invalid');
  await screen.findByText('Bộ lọc nhật ký không hợp lệ');
  expect(calls).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole('button', { name: 'Xóa bộ lọc không hợp lệ' }),
  );
  await historyTable();
  expect(calls).toHaveBeenCalledOnce();
});

test('empty history offers scope-aware guidance and retries transient read failures locally', async () => {
  let failing = true;
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () =>
      failing
        ? auditMockProblem(500, 'unexpected')
        : HttpResponse.json(page([])),
    ),
  );
  const { user } = await mount();
  const retry = await screen.findByRole('button', { name: 'Thử lại' });
  failing = false;
  await user.click(retry);
  await screen.findByText('Không có sự kiện phù hợp');
  expect(screen.getByRole('button', { name: 'Tiếp' })).toBeDisabled();
});

test('additional actor results use cursor-only lookup and selected names survive picker closure', async () => {
  const calls: URL[] = [];
  const actors = Array.from({ length: 20 }, (_, index) => ({
    id: `80000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    displayName: `Lê Văn ${index + 1}`,
    isActive: true,
  }));
  server.use(
    http.get(`*${apiRoutes.audit.actors}`, ({ request }) => {
      const url = new URL(request.url);
      calls.push(url);
      return HttpResponse.json({
        ...page(),
        items: url.searchParams.has('Cursor')
          ? [
              {
                id: fixtureActors.Owner.id,
                displayName: 'Vũ Minh An',
                isActive: false,
              },
            ]
          : actors,
        hasMore: !url.searchParams.has('Cursor'),
        nextCursor: url.searchParams.has('Cursor') ? null : 'actors-next',
      });
    }),
  );
  const { user } = await mount();
  await historyTable();
  await user.click(
    screen.getByRole('button', { name: 'Tác nhân Chọn tác nhân' }),
  );
  await user.click(
    await screen.findByRole('button', { name: 'Thêm tác nhân' }),
  );
  await user.click(
    await screen.findByRole('button', { name: 'Vũ Minh An (Ngưng hoạt động)' }),
  );
  expect(Object.fromEntries(calls[1].searchParams)).toEqual({
    Cursor: 'actors-next',
  });
  expect(
    screen.getByRole('button', { name: 'Tác nhân Vũ Minh An' }),
  ).toBeInTheDocument();
});

test('full resource history keeps its target when clearing filters and can return to central history', async () => {
  const { user, router } = await mount(
    `/app/audit?scope=all&range=history&resourceType=Property&resourceId=${P}&outcome=Denied`,
  );
  await historyTable();
  expect(screen.getByLabelText('Khoảng thời gian hiệu lực')).toHaveTextContent(
    'Toàn bộ lịch sử',
  );
  await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('outcome'),
    ).toBe(false),
  );
  expect(
    new URLSearchParams(router.state.location.search).get('resourceId'),
  ).toBe(P);
  await user.click(screen.getByRole('button', { name: 'Về nhật ký chung' }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('resourceId'),
    ).toBe(false),
  );
});

test('event inspection is lazy and Back/Forward retains the visited cursor page', async () => {
  const lists: URL[] = [];
  const detailCalls = vi.fn();
  const detail = auditFixtureDetails[1];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      const url = new URL(request.url);
      lists.push(url);
      return HttpResponse.json(
        url.searchParams.has('Cursor')
          ? page([detail.event])
          : page([detail.event], 'opaque-page-2'),
      );
    }),
    http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () => {
      detailCalls();
      return HttpResponse.json(detail);
    }),
  );
  const { user, router } = await mount();
  await historyTable();
  expect(detailCalls).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Tiếp' }));
  await waitFor(() => expect(lists).toHaveLength(2));
  const opener = screen.getByRole('link', {
    name: new RegExp(`Xem sự kiện ${detail.event.id}`),
  });
  await user.click(opener);
  const panel = await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await within(panel).findByText('Dữ liệu kiểm tra tổng hợp');
  expect(detailCalls).toHaveBeenCalledTimes(1);
  expect(router.state.location.pathname).toBe(`/app/audit/${detail.event.id}`);
  expect(
    screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
  ).not.toBeInTheDocument();
  expect(lists).toHaveLength(2);
  await act(() => router.navigate(-1));
  await waitFor(() =>
    expect(
      screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
    ).not.toBeInTheDocument(),
  );
  await historyTable();
  expect(screen.getByRole('button', { name: 'Trước' })).toBeEnabled();
  await act(() => router.navigate(1));
  await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await waitFor(() => expect(detailCalls).toHaveBeenCalledTimes(2));
  expect(lists).toHaveLength(2);
});

test('a legacy direct event redirects to detail and returns within Audit and scoped workflow investigation uses all history', async () => {
  const detail = auditFixtureDetails[1];
  const { user, router } = await mount(
    `/app/audit?propertyId=${P}&eventId=${detail.event.id}`,
  );
  const panel = await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await within(panel).findByText('Dữ liệu kiểm tra tổng hợp');
  await user.click(
    within(panel).getByRole('link', { name: 'Lịch sử workflow' }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
    ).not.toBeInTheDocument(),
  );
  let params = new URLSearchParams(router.state.location.search);
  expect(params.get('propertyId')).toBe(P);
  expect(params.get('workflowReference')).toBe(detail.event.workflowReference);
  expect(params.get('range')).toBe('history');
  expect(params.has('fromUtc')).toBe(false);
  await act(() =>
    router.navigate(`/app/audit?propertyId=${P}&eventId=${detail.event.id}`, {
      replace: true,
    }),
  );
  await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
    ).not.toBeInTheDocument(),
  );
  expect(router.state.location.pathname).toBe('/app/audit');
  params = new URLSearchParams(router.state.location.search);
  expect(params.has('eventId')).toBe(false);
});

test.each(Array.from({ length: 8 }, (_, bits) => bits))(
  'detail renders independent redaction flags, combination %i',
  async (bits) => {
    const original = auditFixtureDetails[1];
    const changeHidden = Boolean(bits & 1),
      reasonHidden = Boolean(bits & 2),
      accessHidden = Boolean(bits & 4);
    server.use(
      http.get(`*${apiRoutes.audit.detail(original.event.id)}`, () =>
        HttpResponse.json({
          ...original,
          changes: [
            {
              name: 'Marker',
              before: changeHidden ? null : '',
              after: changeHidden ? null : '<script>visible-marker</script>',
              isRedacted: changeHidden,
            },
            { name: 'Absent', before: null, after: 'set', isRedacted: false },
          ],
          businessReason: reasonHidden ? null : 'visible-reason',
          isBusinessReasonRedacted: reasonHidden,
          actor: { ...original.actor, roles: [], capabilities: [] },
          isActorAccessRedacted: accessHidden,
        }),
      ),
    );
    await mount(`/app/audit?scope=all&eventId=${original.event.id}`);
    const panel = await screen.findByRole('region', {
      name: 'Chi tiết sự kiện',
    });
    await within(panel).findByRole('heading', {
      name: 'Thay đổi',
    });
    if (changeHidden)
      expect(
        within(panel).getByText('Nội dung thay đổi được ẩn.'),
      ).toBeVisible();
    else
      expect(
        within(panel).queryByText('Nội dung thay đổi được ẩn.'),
      ).not.toBeInTheDocument();
    if (!changeHidden) {
      expect(within(panel).getByText('Chuỗi rỗng')).toBeVisible();
      expect(
        within(panel).getByText('<script>visible-marker</script>'),
      ).toBeVisible();
    }
    // DOM inspection explicitly checks that DTO text cannot create executable markup.
    // eslint-disable-next-line testing-library/no-node-access
    expect(panel.querySelector('script')).toBeNull();
    expect(
      within(panel).getByText(
        reasonHidden ? 'Lý do được ẩn.' : 'visible-reason',
      ),
    ).toBeVisible();
    expect(
      within(panel).getByText(
        accessHidden
          ? 'Không có vai trò được phép hiển thị.'
          : 'Không ghi nhận vai trò.',
      ),
    ).toBeVisible();
    expect(
      within(panel).getByText(
        accessHidden
          ? 'Không có quyền được phép hiển thị.'
          : 'Không ghi nhận quyền.',
      ),
    ).toBeVisible();
  },
);

test.each([404, 403])(
  'detail failure %i hides evidence with safe recovery semantics',
  async (status) => {
    const detail = auditFixtureDetails[1];
    server.use(
      http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
        auditMockProblem(status, 'not_accessible'),
      ),
    );
    await mount(`/app/audit?scope=all&eventId=${detail.event.id}`);
    if (status === 404) await screen.findByText('Không thể xem sự kiện');
    else {
      await screen.findByRole('button', {
        name: 'Kiểm tra lại quyền truy cập',
      });
      expect(
        screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
      ).not.toBeInTheDocument();
    }
    expect(
      screen.queryByText('Dữ liệu kiểm tra tổng hợp'),
    ).not.toBeInTheDocument();
  },
);

test.each(['resource', 'actor'])(
  'event %s investigation replaces incidental filters and preserves P',
  async (target) => {
    const detail = auditFixtureDetails[1];
    const { user, router } = await mount(
      `/app/audit?propertyId=${P}&action=Property.Updated&eventId=${detail.event.id}`,
    );
    const panel = await screen.findByRole('region', {
      name: 'Chi tiết sự kiện',
    });
    const label =
      target === 'resource'
        ? 'Lịch sử tài nguyên'
        : 'Thao tác của tác nhân · 7 ngày';
    await user.click(await within(panel).findByRole('link', { name: label }));
    const params = new URLSearchParams(router.state.location.search);
    expect(params.get('propertyId')).toBe(P);
    expect(params.has('action')).toBe(false);
    expect(params.has('eventId')).toBe(false);
    expect(params.get('range')).toBe(
      target === 'resource' ? 'history' : 'recent',
    );
    expect(params.get(target === 'resource' ? 'resourceId' : 'actorId')).toBe(
      target === 'resource' ? detail.event.resourceId : detail.event.actorId,
    );
  },
);

test.each(['id', 'property'])(
  'detail %s mismatch is rejected before rendering evidence',
  async (mismatch) => {
    const detail = auditFixtureDetails[1];
    server.use(
      http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
        HttpResponse.json({
          ...detail,
          event: {
            ...detail.event,
            ...(mismatch === 'id'
              ? { id: auditFixtureDetails[2].event.id }
              : { propertyId: fixtureIds.propertyB }),
          },
          businessReason: 'mismatched-evidence-must-not-render',
        }),
      ),
    );
    await mount(`/app/audit?propertyId=${P}&eventId=${detail.event.id}`);
    const panel = await screen.findByRole('region', {
      name: 'Chi tiết sự kiện',
    });
    await within(panel).findByRole('button', { name: 'Thử lại' });
    expect(
      within(panel).queryByLabelText('Thông tin sự kiện'),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByText('mismatched-evidence-must-not-render'),
    ).not.toBeInTheDocument();
  },
);

test('scope navigation while detail is pending cannot adopt late detail evidence', async () => {
  const detail = auditFixtureDetails[1];
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, async () => {
      requested();
      await pending;
      return HttpResponse.json({
        ...detail,
        businessReason: 'late-detail-evidence',
      });
    }),
  );
  const { router } = await mount(
    `/app/audit?scope=all&eventId=${detail.event.id}`,
  );
  await waitFor(() => expect(requested).toHaveBeenCalled());
  await act(() => router.navigate(`/app/audit?propertyId=${P}`));
  await historyTable();
  await act(async () => {
    release();
    await delay(20);
  });
  expect(
    screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText('late-detail-evidence')).not.toBeInTheDocument();
});

test('a canonical direct detail makes no list request and Back starts the first batch', async () => {
  const lists = vi.fn();
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      lists();
      return HttpResponse.json(page());
    }),
  );
  const detail = auditFixtureDetails[1];
  const { user, router } = await mount(
    `/app/audit/${detail.event.id}?scope=all`,
  );
  const content = await screen.findByRole('region', {
    name: 'Chi tiết sự kiện',
  });
  await within(content).findByRole('table', { name: 'Thay đổi của sự kiện' });
  expect(lists).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe(`/app/audit/${detail.event.id}`);
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  const table = await historyTable();
  expect(lists).toHaveBeenCalledTimes(1);
  for (const header of [
    'Thời điểm (UTC+07:00)',
    'Tác nhân',
    'Hành động',
    'Tài nguyên',
    'Phạm vi',
    'Kết quả',
    'Mã lý do',
    'Thao tác',
  ])
    expect(
      within(table).getByRole('columnheader', { name: header }),
    ).toBeVisible();
});

test('Property switching from canonical detail returns to a clean scoped list', async () => {
  const detail = auditFixtureDetails[1];
  const { user, router } = await mount(
    `/app/audit/${detail.event.id}?scope=all&action=Old.Action`,
  );
  await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await user.click(screen.getByRole('combobox', { name: /Phạm vi khu trọ:/ }));
  await user.click(
    await screen.findByRole('option', { name: /Khu trọ An Bình/ }),
  );
  await historyTable();
  expect(router.state.location.pathname).toBe('/app/audit');
  expect(router.state.location.search).toBe(`?propertyId=${P}`);
  expect(
    screen.queryByRole('region', { name: 'Chi tiết sự kiện' }),
  ).not.toBeInTheDocument();
});

test.each([
  'not-an-id',
  '50000000-0000-4000-8000-000000000002?scope=all&eventId=50000000-0000-4000-8000-000000000003',
])(
  'invalid or conflicting detail identity never requests evidence: %s',
  async (suffix) => {
    const requests = vi.fn();
    server.use(
      http.get(`*${apiRoutes.audit.collection}/*`, () => {
        requests();
        return HttpResponse.json({});
      }),
    );
    await mount(
      `/app/audit/${suffix}${suffix.includes('?') ? '' : '?scope=all'}`,
    );
    await screen.findByRole('button', { name: 'Xóa bộ lọc không hợp lệ' });
    expect(requests).not.toHaveBeenCalled();
  },
);

test('detail authorization loss also suppresses the previously visited list', async () => {
  const detail = auditFixtureDetails[1];
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => HttpResponse.json(page())),
    http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
      auditMockProblem(403, 'not_accessible'),
    ),
  );
  const { user, router } = await mount();
  await historyTable();
  await user.click(
    screen.getByRole('link', {
      name: new RegExp(`Xem sự kiện ${detail.event.id}`),
    }),
  );
  await screen.findByRole('button', { name: 'Kiểm tra lại quyền truy cập' });
  await act(() => router.navigate(-1));
  expect(
    screen.queryByRole('table', { name: 'Lịch sử thao tác' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Kiểm tra lại quyền truy cập' }),
  ).toBeVisible();
});

test('action search selects directly without exact-code entry', async () => {
  const { user } = await mount();
  await historyTable();
  await enterCode(user, 'Hành động', 'Historical.CustomAction');
  expect(
    screen.queryByRole('button', { name: 'Nhập mã chính xác' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Hành động' })).toHaveTextContent(
    'Historical.CustomAction',
  );
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await historyTable();
});
