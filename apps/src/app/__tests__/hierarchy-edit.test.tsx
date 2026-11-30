import { act, fireEvent, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import {
  buildingPath,
  capturedClient,
  edit,
  floorPath,
  mount,
  p,
  seed,
} from '@/app/__tests__/hierarchy-harness';
import { useNotifications } from '@/components/ui/notifications';
import { apiRoutes } from '@/lib/api-routes';
import { queryDescriptor } from '@/lib/query-keys';
import {
  fixtureActor,
  mockBuildings,
  mockFloors,
  mockPropertyAccess,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

test.each(['buildings', 'floors'] as const)(
  '%s filters hide failed cached reads and detail links retain list context',
  async (kind) => {
    seed();
    const isBuildingList = kind === 'buildings';
    const path = isBuildingList
      ? `/app/properties/${p}?propertyId=${p}&tab=structure`
      : buildingPath();
    const collection = isBuildingList
      ? apiRoutes.buildings.collection(p)
      : apiRoutes.floors.collection(p, mockBuildings[0].id);
    const noun = isBuildingList ? 'tòa nhà' : 'tầng';
    const item = isBuildingList ? mockBuildings[0] : mockFloors[0];
    const actionName = isBuildingList
      ? `Chi tiết tòa nhà ${item.code}`
      : `Xem chi tiết ${noun} ${item.code} · ${item.name}`;
    const queryKey = isBuildingList ? 'structureBuildingQ' : 'q';
    const router = await mount(path);
    const section = within(
      await screen.findByRole('region', {
        name: isBuildingList ? 'Danh sách tòa nhà' : 'Tầng',
      }),
    );
    await section.findByRole('link', { name: actionName });
    server.use(
      http.get(`*${collection}`, () =>
        HttpResponse.json({ title: 'Unavailable' }, { status: 503 }),
      ),
    );
    await act(async () => {
      await capturedClient.invalidateQueries({
        predicate: (query) => queryDescriptor(query)?.resource === kind,
      });
    });
    const retryName = isBuildingList ? 'Thử tải lại' : 'Thử lại';
    await section.findByRole('button', { name: retryName });
    if (isBuildingList)
      expect(
        section.getByRole('link', { name: actionName }),
      ).toBeInTheDocument();
    else
      expect(
        section.queryByRole('link', { name: actionName }),
      ).not.toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(section.getByRole('button', { name: retryName }));
    await section.findByRole('link', { name: actionName });
    await userEvent.click(screen.getByRole('combobox', { name: 'Trạng thái' }));
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'Ngưng hoạt động',
      }),
    );
    await section.findByText(new RegExp(`Không tìm thấy ${noun}`));
    expect(
      section.queryByRole('link', { name: actionName }),
    ).not.toBeInTheDocument();
    await userEvent.click(section.getByRole('button', { name: 'Xóa bộ lọc' }));
    await section.findByRole('link', { name: actionName });
    await userEvent.type(section.getByLabelText(`Tìm ${noun}`), item.code);
    await waitFor(() =>
      expect(
        new URLSearchParams(router.state.location.search).get(queryKey),
      ).toBe(item.code),
    );
    await waitFor(() => {
      const href = section
        .getByRole('link', { name: actionName })
        .getAttribute('href')!;
      const returnTo = new URL(href, 'https://bhms.local').searchParams.get(
        'returnTo',
      );
      expect(returnTo).toContain(`${queryKey}=${item.code}`);
    });
    await waitFor(() => {
      expect(
        capturedClient.isFetching({
          predicate: (query) => queryDescriptor(query)?.resource === kind,
        }),
      ).toBe(0);
    });
    const detailLink = section.getByRole('link', {
      name: actionName,
    });

    if (kind === 'buildings') {
      expect(
        section.getByRole('button', { name: `${item.code} · ${item.name}` }),
      ).toHaveAttribute('aria-expanded', 'false');
    } else {
      expect(detailLink).toHaveAttribute(
        'href',
        section
          .getByRole('link', { name: `${item.code} · ${item.name}` })
          .getAttribute('href'),
      );
    }

    await userEvent.click(detailLink);
    await screen.findByRole('heading', {
      name: `${item.code} · ${item.name}`,
      level: 1,
    });
    const returnTo = new URLSearchParams(router.state.location.search).get(
      'returnTo',
    );
    expect(returnTo).toContain(`${queryKey}=${item.code}`);
  },
);

test('pending Building write blocks duplicate submit and dismissal until authoritative completion', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const writes = vi.fn();
  server.use(
    http.put(
      `*${apiRoutes.buildings.detail(':propertyId', ':buildingId')}`,
      async () => {
        writes();
        await gate;
        mockBuildings[0].name = 'Committed';
        mockBuildings[0].version++;

        return HttpResponse.json(mockBuildings[0]);
      },
    ),
  );
  await mount(buildingPath());
  const dialog = within(await edit('tòa nhà'));
  await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
  await userEvent.type(dialog.getByLabelText('Tên tòa nhà'), 'Committed');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
  expect(dialog.getByRole('button', { name: 'Đóng hộp thoại' })).toBeDisabled();
  expect(dialog.getByLabelText('Tên tòa nhà')).toBeDisabled();
  fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(writes).toHaveBeenCalledTimes(1);
  await act(async () => release());
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

test('permission loss during Floor editing preserves the draft with one API notification and no write', async () => {
  seed();
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PUT') writes();
  });
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Tên tầng'));
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Preserved');
  const access = mockPropertyAccess(fixtureActor('Owner').id, p)!;
  server.use(
    http.get(`*${apiRoutes.properties.access(':propertyId')}`, () =>
      HttpResponse.json({
        ...access,
        effectiveCapabilities: ['property.read'],
      }),
    ),
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(dialog.getByLabelText('Tên tầng')).toHaveValue('Preserved');
  expect(writes).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(useNotifications.getState().notifications).toHaveLength(1),
  );
  server.events.removeAllListeners();
});

test.each(['building', 'floor'] as const)(
  'background %s refresh never overwrites draft or accepted revision',
  async (kind) => {
    seed();
    const noun = kind === 'building' ? 'tòa nhà' : 'tầng';
    const item = kind === 'building' ? mockBuildings[0] : mockFloors[0];
    await mount(kind === 'building' ? buildingPath() : floorPath());
    const dialog = within(await edit(noun));
    await userEvent.clear(dialog.getByLabelText(`Tên ${noun}`));
    await userEvent.type(dialog.getByLabelText(`Tên ${noun}`), 'Draft');
    item.name = 'Other editor';
    item.version++;
    await act(async () => {
      await capturedClient.invalidateQueries({
        predicate: (query) => queryDescriptor(query)?.resource === kind,
      });
    });
    expect(dialog.getByLabelText(`Tên ${noun}`)).toHaveValue('Draft');
    await waitFor(() =>
      expect(
        dialog.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled(),
    );
    expect(useNotifications.getState().notifications).toHaveLength(0);
  },
);

test('committed Floor save with failed refetch shows one warning and never repeats the write', async () => {
  seed();
  let saved = false;
  const writes = vi.fn();
  server.use(
    http.put(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      async ({ request }) => {
        writes();
        Object.assign(mockFloors[0], await request.json(), { version: 2 });
        saved = true;

        return HttpResponse.json(mockFloors[0]);
      },
    ),
    http.get(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () =>
        saved
          ? HttpResponse.json({ title: 'Unavailable' }, { status: 503 })
          : HttpResponse.json(mockFloors[0]),
    ),
  );
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Tên tầng'));
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Committed');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(dialog.getByLabelText('Tên tầng')).toHaveValue('Committed');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(writes).toHaveBeenCalledTimes(1);
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'warning' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
});

test('server Floor order validation preserves its message and focuses the mapped field', async () => {
  seed();
  server.use(
    http.put(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () =>
        HttpResponse.json(
          {
            status: 400,
            code: 'validation_failed',
            title: 'Invalid',
            errors: { DisplayOrder: ['Choose a supported order.'] },
          },
          { status: 400 },
        ),
    ),
  );
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Thứ tự hiển thị'));
  await userEvent.type(dialog.getByLabelText('Thứ tự hiển thị'), '8');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await dialog.findByText('Choose a supported order.');
  expect(
    dialog.queryByText(
      'Thứ tự hiển thị phải là số nguyên từ 0 đến 2147483647.',
    ),
  ).not.toBeInTheDocument();
  expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(useNotifications.getState().notifications[0].message).toBe(
    'Choose a supported order.',
  );
  expect(useNotifications.getState().queue).toHaveLength(0);
});
