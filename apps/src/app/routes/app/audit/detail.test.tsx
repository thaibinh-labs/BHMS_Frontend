import { act, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { P, historyTable, mount, page } from '@/app/__tests__/audit-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureIds } from '@/testing/mocks/access-fixtures';
import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent } from '@/testing/test-utils';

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
