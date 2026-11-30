import { act, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';

import {
  P,
  event,
  historyTable,
  mount,
  page,
  selectAudit,
} from '@/app/__tests__/audit-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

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
