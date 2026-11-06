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

test('neutral references produce Vietnamese Before/After text in the common table', async () => {
  const Q = fixtureIds.propertyB;
  const role = fixtureIds.ownerRole;
  const prior = `${P}:${role}:billing.manage`;
  const next = `${prior};${Q}:${role}:invoice.manage`;
  const detail = {
    ...auditFixtureDetails[0],
    event: {
      ...auditFixtureDetails[0].event,
      action: 'access.user.replace',
      resource: { ...auditFixtureDetails[0].event.resource, type: 'User' },
    },
    changes: [
      { name: 'Assignments', before: prior, after: next, isRedacted: false },
      {
        name: 'IsGlobalOwner',
        before: 'False',
        after: 'False',
        isRedacted: false,
      },
    ],
    references: [
      {
        type: 'Property',
        id: P,
        propertyId: P,
        current: { code: 'P1', name: 'Riverside' },
      },
      {
        type: 'Property',
        id: Q,
        propertyId: Q,
        current: { code: 'P2', name: 'Garden' },
      },
      {
        type: 'Role',
        id: role,
        propertyId: P,
        current: { code: null, name: 'Cashier' },
      },
      { type: 'Role', id: role, propertyId: Q, current: null },
    ],
  };
  let directoryReads = 0;
  server.use(
    http.get(`*${apiRoutes.audit.detail(detail.event.id)}`, () =>
      HttpResponse.json(detail),
    ),
    http.get('*/api/v1/access/*', () => {
      directoryReads++;

      return HttpResponse.json({});
    }),
  );
  await mount(`/app/audit/${detail.event.id}?scope=all`);
  const table = await screen.findByRole('table', {
    name: 'Thay đổi của sự kiện',
  });
  await waitFor(() => expect(table).toHaveTextContent('Garden'));
  expect(table).toHaveTextContent('Riverside');
  expect(table).toHaveTextContent('Cashier');
  expect(table).toHaveTextContent('Quản lý · Hóa đơn');
  expect(table).not.toHaveTextContent('invoice.manage');
  expect(table).not.toHaveTextContent('billing.manage');
  expect(table).toHaveTextContent(`ID: ${role}`);
  expect(
    screen.getByText(
      'Tên khu trọ, vai trò và nhân viên trong phần quyền là tên hiện tại khi tra cứu.',
    ),
  ).toBeVisible();
  const disclosure = screen.getByText('Chi tiết kỹ thuật');
  const technical = screen.getByRole('table', {
    name: 'Giá trị kỹ thuật của thay đổi',
    hidden: true,
  });
  expect(technical).not.toBeVisible();
  await userEvent.setup().click(disclosure);
  expect(technical).toBeVisible();
  expect(within(technical).getByText(prior, { exact: true })).toBeVisible();
  expect(within(technical).getByText(next, { exact: true })).toBeVisible();
  const ownerRow = within(table).getByRole('row', { name: /Chủ hệ thống/ });
  expect(
    within(ownerRow)
      .getAllByRole('cell')
      .slice(1)
      .map((cell) => cell.textContent),
  ).toEqual(['Không', 'Không']);
  expect(directoryReads).toBe(0);
  expect(detail.changes[0].after).toBe(next);
});

test.each(['masked', 'forbidden'])(
  'technical evidence resets on navigation and clears when %s',
  async (failure) => {
    const role = '33333333-3333-4333-8333-333333333333';
    const raw = `${P}:${role}:billing.manage`;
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
        {
          type: 'Role',
          id: role,
          propertyId: P,
          current: { code: null, name: 'Cashier' },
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
        'Tên khu trọ, vai trò và nhân viên trong phần quyền là tên hiện tại khi tra cứu.',
      ),
    ).not.toBeInTheDocument();
  },
);

const event = (number: number, propertyId: string | null = null) => ({
  ...auditFixtureDetails[1].event,
  id: `70000000-0000-4000-8000-${String(number).padStart(12, '0')}`,
  action: `Action.${number}`,
  property: propertyId === null ? null : { id: propertyId, current: null },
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
  await user.click(
    screen.getByRole('combobox', {
      name: `Tìm ${label.toLocaleLowerCase('vi-VN')}`,
    }),
  );
  await user.paste(value);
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
  expect(screen.queryByLabelText('Bộ lọc đã áp dụng')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await waitFor(() => expect(calls).toHaveLength(2));
  expect(calls[1].searchParams.get('Action')).toBe('Historical.CustomAction');
  expect(calls[1].searchParams.get('Outcome')).toBe('Denied');
  const form = screen.getByRole('form', { name: 'Bộ lọc nhật ký' });
  const chips = within(form).getByLabelText('Bộ lọc đã áp dụng');
  expect(
    chips.compareDocumentPosition(
      within(form).getByRole('button', { name: 'Áp dụng bộ lọc' }),
    ) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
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

test('header return survives applying filters and broadening a contextual search', async () => {
  const source = `/app/users/${fixtureActors.Manager.id}?scope=all`;
  const { user, router } = await mount(
    `/app/audit?scope=all&range=history&resourceType=User&resourceId=${fixtureActors.Manager.id}&returnTo=${encodeURIComponent(source)}`,
  );
  await screen.findByRole('form', { name: 'Bộ lọc nhật ký' });
  const header = screen.getByRole('group', { name: 'Thao tác trang' });
  expect(
    within(header).getByRole('link', { name: 'Quay lại tài nguyên' }),
  ).toHaveAttribute('href', source);
  await selectAudit(user, 'Kết quả', 'Bị từ chối');
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await screen.findByRole('button', { name: /Xóa Kết quả/ });
  expect(
    new URLSearchParams(router.state.location.search).get('returnTo'),
  ).toBe(source);
  await user.click(screen.getByRole('button', { name: /Xóa Loại tài nguyên/ }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('resourceId'),
    ).toBe(false),
  );
  expect(
    new URLSearchParams(router.state.location.search).get('returnTo'),
  ).toBe(source);
  expect(
    within(header).getByRole('link', { name: 'Quay lại tài nguyên' }),
  ).toHaveAttribute('href', source);
});

test('selected resource identity exposes the full ID and opens exact entry without applying filters', async () => {
  const calls = vi.fn();
  const selected = {
    ...auditFixtureDetails[1].event,
    resource: {
      type: 'Building',
      id: P,
      reference: 'Historical reference',
      current: { code: 'B1', name: 'Tòa A' },
    },
  };
  server.use(
    http.get(`*${apiRoutes.audit.collection}`, () => {
      calls();

      return HttpResponse.json(page([selected]));
    }),
  );
  const { user } = await mount(
    `/app/audit?scope=all&range=history&resourceType=Building&resourceId=${P}`,
  );
  await historyTable();
  const chips = screen.getByLabelText('Bộ lọc đã áp dụng');
  const trigger = within(chips).getByRole('button', {
    name: /Thông tin tài nguyên/,
  });
  expect(trigger).toHaveTextContent('Tòa nhà: B1 · Tòa A');
  expect(chips).not.toHaveTextContent('Historical reference');
  expect(screen.queryByLabelText('ID tài nguyên')).not.toBeInTheDocument();
  await user.click(trigger);
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(P)).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', { name: 'Chỉnh sửa ID' }),
  );
  await waitFor(() =>
    expect(screen.getByLabelText('ID tài nguyên')).toHaveFocus(),
  );
  expect(screen.getByLabelText('ID tài nguyên')).toHaveValue(P);
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeDisabled();
  expect(calls).toHaveBeenCalledOnce();
  await user.clear(screen.getByLabelText('ID tài nguyên'));
  await user.type(screen.getByLabelText('ID tài nguyên'), fixtureIds.propertyB);
  const advanced = screen.getByRole('region', { name: /Bộ lọc nâng cao/ });
  expect(advanced).not.toHaveTextContent('B1 · Tòa A');
  expect(
    within(chips).getByRole('button', { name: /Thông tin tài nguyên/ }),
  ).toHaveTextContent('B1 · Tòa A');
  expect(calls).toHaveBeenCalledOnce();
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
  await user.click(screen.getByRole('button', { name: 'Làm mới' }));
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

test('contextual reset keeps its target and removing resource chips broadens the search', async () => {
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
  expect(
    screen.queryByRole('button', { name: 'Về nhật ký chung' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Xóa Loại tài nguyên/ }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('resourceId'),
    ).toBe(false),
  );
  expect(new URLSearchParams(router.state.location.search).get('range')).toBe(
    'recent',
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
  const table = await historyTable();
  expect(within(table).getAllByRole('link')).toHaveLength(1);
  await user.click(within(table).getByRole('cell', { name: 'Chủ hệ thống' }));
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
  await waitFor(() =>
    expect(
      screen.getByRole('link', {
        name: `Xem chi tiết sự kiện ${detail.event.id}`,
      }),
    ).toHaveFocus(),
  );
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
          actorAccessSnapshot: {
            ...original.actorAccessSnapshot,
            roles: [],
            capabilities: [],
            isRedacted: accessHidden,
          },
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
    await userEvent.click(
      within(panel).getByRole('button', { name: 'Chi tiết quyền' }),
    );
    const permissions = screen.getByRole('dialog', {
      name: 'Quyền tác nhân tại thời điểm sự kiện',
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
      within(permissions).getByText(
        accessHidden
          ? 'Không có vai trò được phép hiển thị.'
          : 'Không ghi nhận vai trò.',
      ),
    ).toBeVisible();
    expect(
      within(permissions).getByText(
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
      target === 'resource' ? detail.event.resource.id : detail.event.actor.id,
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
              : { property: { id: fixtureIds.propertyB, current: null } }),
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
  expect(within(content).getByText('Chủ hệ thống')).toBeVisible();
  expect(within(content).getByText('Có ghi nhận')).toBeVisible();
  expect(within(content).getByText('Địa chỉ')).toBeVisible();
  expect(lists).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe(`/app/audit/${detail.event.id}`);
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  const table = await historyTable();
  expect(lists).toHaveBeenCalledTimes(1);
  for (const header of [
    'Thời điểm (UTC+07:00)',
    'Tác nhân (tên hiện tại)',
    'Hành động',
    'Tài nguyên',
    'Phạm vi',
    'Kết quả',
    'Thao tác',
  ])
    expect(
      within(table).getByRole('columnheader', { name: header }),
    ).toBeVisible();
});

test('list displays API actor names without directory reads, and translated filters transmit stable codes', async () => {
  const actors = vi.fn();
  const users = vi.fn();
  const requests: URL[] = [];
  server.use(
    http.get(`*${apiRoutes.audit.actors}`, () => {
      actors();

      return HttpResponse.json(page([]));
    }),
    http.get('*/api/v1/users', () => {
      users();

      return HttpResponse.json({});
    }),
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) => {
      requests.push(new URL(request.url));

      return HttpResponse.json(
        page([
          {
            ...auditFixtureDetails[2].event,
            actor: {
              ...auditFixtureDetails[2].event.actor,
              currentDisplayName: 'Tên từ sự kiện',
            },
          },
        ]),
      );
    }),
  );
  const { user, router } = await mount();
  const table = await historyTable();
  expect(within(table).getByText('Tên từ sự kiện')).toBeVisible();
  expect(within(table).getByText('Khu trọ')).toBeVisible();
  await selectAudit(user, 'Hành động', 'Cập nhật khu trọ');
  expect(requests).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(requests[1].searchParams.get('Action')).toBe('property.update');
  expect(new URLSearchParams(router.state.location.search).get('action')).toBe(
    'property.update',
  );
  expect(
    screen.getByRole('button', { name: /Hành động: Cập nhật khu trọ/ }),
  ).toBeVisible();
  expect(actors).not.toHaveBeenCalled();
  expect(users).not.toHaveBeenCalled();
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
      name: new RegExp(`Xem chi tiết sự kiện ${detail.event.id}`),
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

test('detail retains the returned reason and historical IDs without exposing technical identities', async () => {
  const original = auditFixtureDetails[1];
  server.use(
    http.get(`*${apiRoutes.audit.detail(original.event.id)}`, () =>
      HttpResponse.json({
        ...original,
        event: {
          ...original.event,
          action: 'building.create',
          outcome: 'Denied',
          reasonCode: 'building.duplicate_code',
          actor: { ...original.event.actor, currentDisplayName: null },
          resource: {
            type: 'Building',
            id: null,
            reference: null,
            current: null,
          },
        },
        changes: [
          {
            name: 'BuildingId',
            before: null,
            after: 'recorded-historical-id',
            isRedacted: false,
          },
        ],
      }),
    ),
  );
  await mount(`/app/audit/${original.event.id}?scope=all`);
  const panel = await screen.findByRole('region', { name: 'Chi tiết sự kiện' });
  await within(panel).findByText('building.duplicate_code');
  expect(within(panel).getByText('recorded-historical-id')).toBeVisible();

  for (const value of [
    original.event.id,
    original.event.actor.id!,
    P,
    original.traceId!,
    'Thông tin kỹ thuật',
  ]) {
    expect(
      within(panel).queryByText(value, { exact: true }),
    ).not.toBeInTheDocument();
  }

  expect(
    within(panel).getAllByText('Không ghi nhận').length,
  ).toBeGreaterThanOrEqual(3);
  expect(
    within(panel).getByRole('link', { name: 'Thao tác của tác nhân · 7 ngày' }),
  ).toHaveAttribute('href', expect.stringContaining(original.event.actor.id!));
});

test.each([false, true])(
  'an open permission sheet is discarded on navigation, denied destination %s',
  async (denied) => {
    const first = auditFixtureDetails[1];
    const next = auditFixtureDetails[5];
    if (denied)
      server.use(
        http.get(`*${apiRoutes.audit.detail(next.event.id)}`, () =>
          auditMockProblem(403, 'not_accessible'),
        ),
      );
    const { user, router } = await mount(
      `/app/audit/${first.event.id}?scope=all`,
    );
    await user.click(
      await screen.findByRole('button', { name: 'Chi tiết quyền' }),
    );
    await screen.findByRole('dialog', {
      name: 'Quyền tác nhân tại thời điểm sự kiện',
    });
    await act(() => router.navigate(`/app/audit/${next.event.id}?scope=all`));
    if (denied)
      await screen.findByRole('button', {
        name: 'Kiểm tra lại quyền truy cập',
      });
    else await screen.findByText('Hệ thống', { exact: true });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  },
);

test('system events with no changes keep a compact empty state and omit absent reason codes', async () => {
  const original = auditFixtureDetails[5];
  server.use(
    http.get(`*${apiRoutes.audit.detail(original.event.id)}`, () =>
      HttpResponse.json({ ...original, changes: [], businessReason: null }),
    ),
  );
  await mount(`/app/audit/${original.event.id}?scope=all`);
  await screen.findByText('Không ghi nhận thay đổi.');
  expect(screen.getByText('Hệ thống', { exact: true })).toBeVisible();
  expect(
    screen.queryByText('Mã lý do:', { exact: true }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('Lý do nghiệp vụ', { exact: true })).toBeVisible();
});
