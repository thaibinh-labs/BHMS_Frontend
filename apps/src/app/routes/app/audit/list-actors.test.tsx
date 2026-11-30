import { fireEvent, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import {
  P,
  historyTable,
  mount,
  page,
  selectAudit,
} from '@/app/__tests__/audit-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { auditFixtureNow } from '@/testing/mocks/audit-fixtures';
import { auditMockProblem } from '@/testing/mocks/audit-handlers';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

test('audit-only staff searches inactive actors with debounce and no administration User requests', async () => {
  mockRoles.find((role) => role.name === 'Manager')!.capabilities = [
    'property.read',
    'audit.read',
  ];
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
  const { user } = await mount(`/app/audit?propertyId=${P}`, 'manager');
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
