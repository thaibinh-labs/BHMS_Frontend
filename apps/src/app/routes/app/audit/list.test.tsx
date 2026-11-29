import { act, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import {
  P,
  enterCode,
  event,
  historyTable,
  mount,
  page,
  selectAudit,
} from '@/app/__tests__/audit-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureIds } from '@/testing/mocks/access-fixtures';
import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

test('neutral references produce Vietnamese Before/After text in the common table', async () => {
  const Q = fixtureIds.propertyB;
  const prior = `${P}:CashierAccountant:`;
  const next = `${prior};${Q}:Manager:`;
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
  expect(table).toHaveTextContent('Thu ngân/Kế toán');
  expect(table).toHaveTextContent('Quản lý');
  expect(table).not.toHaveTextContent('CashierAccountant');
  expect(
    screen.getByText(
      'Tên khu trọ trong phần quyền là tên hiện tại khi tra cứu.',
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
