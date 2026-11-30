import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import {
  addFloor,
  floorId,
  mount,
  propertyUrl,
  room,
  roomId,
} from '@/app/__tests__/room-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureIds, mockRooms } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

test('preview is addressable and closes through history without changing the list query', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(`${propertyUrl}&roomStatus=available`);
  const original = router.state.location.search;
  await userEvent.click(
    (await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' }))[0],
  );
  const preview = await screen.findByRole('dialog', {
    name: 'Xem nhanh phòng 101',
  });
  expect(router.state.location.search).toContain(`roomPreviewId=${roomId}`);
  expect(
    within(preview).getByText('9.223.372.036.854.775.807 ₫'),
  ).toBeInTheDocument();
  expect(within(preview).getByText('0')).toBeInTheDocument();
  expect(
    within(preview).getByRole('link', { name: 'Mở trang chi tiết' }),
  ).toHaveAttribute('href', expect.not.stringContaining('roomPreviewId'));
  await userEvent.click(
    within(preview).getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() => expect(router.state.location.search).toBe(original));
  await router.navigate(1);
  expect(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  ).toBeInTheDocument();
});

test.each(['invalid', `${roomId}&roomPreviewId=${roomId}`])(
  'invalid preview %s is local and recoverable',
  async (value) => {
    mockRooms.push({ ...room, status: 'available' });
    const reads = vi.fn();
    server.use(
      http.get(
        `*${apiRoutes.rooms.detail(fixtureIds.propertyA, 'invalid')}`,
        () => {
          reads();

          return HttpResponse.json({});
        },
      ),
    );
    const router = await mount(
      `${propertyUrl}&roomStatus=available&roomPreviewId=${value}`,
    );
    const preview = await screen.findByRole('dialog');
    expect(
      within(preview).getByText('Trạng thái xem nhanh phòng không hợp lệ'),
    ).toBeInTheDocument();
    await userEvent.click(
      within(preview).getByRole('button', { name: 'Xóa trạng thái xem nhanh' }),
    );
    expect(await screen.findByText('1 phòng phù hợp')).toBeInTheDocument();
    expect(router.state.location.search).toContain('roomStatus=available');
    expect(router.state.location.search).not.toContain('roomPreviewId');
    expect(reads).not.toHaveBeenCalled();
  },
);

test('pending room text commits atomically with preview and remains after direct close', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  const preview = (
    await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' })
  )[0];
  await userEvent.type(screen.getByLabelText('Tìm mã phòng'), 'nomatch');
  await userEvent.click(preview);
  await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' });
  expect(router.state.location.search).toContain('roomQ=nomatch');
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  expect(await screen.findByText('0 phòng phù hợp')).toBeInTheDocument();
  expect(screen.getByLabelText('Tìm mã phòng')).toHaveValue('nomatch');
});

test('drawer editing and lifecycle reuse the versioned form and stay on the same URL', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  const original = router.state.location.search;
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const form = await screen.findByRole('form', { name: 'Chỉnh sửa phòng' });
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.clear(
    within(form).getByLabelText('Loại phòng', { exact: true }),
  );
  await userEvent.type(
    within(form).getByLabelText('Loại phòng', { exact: true }),
    'Updated',
  );
  await userEvent.click(
    within(form).getByRole('button', { name: 'Lưu thay đổi' }),
  );
  expect(await screen.findByText('Updated')).toBeInTheDocument();
  expect(mockRooms[0]).toMatchObject({ typeLabel: 'Updated', version: 2 });
  await userEvent.click(
    screen.getByRole('button', { name: 'Ngưng hoạt động' }),
  );
  const lifecycle = await screen.findByRole('form', {
    name: 'Ngưng hoạt động phòng',
  });
  await userEvent.type(
    within(lifecycle).getByLabelText('Lý do'),
    'Synthetic maintenance',
  );
  await userEvent.click(within(lifecycle).getByRole('checkbox'));
  await userEvent.click(
    within(lifecycle).getByRole('button', { name: 'Xác nhận' }),
  );
  await screen.findByRole('button', { name: 'Kích hoạt lại' });
  expect(mockRooms[0]).toMatchObject({ status: 'inactive', version: 3 });
  expect(router.state.location.search).toBe(original);
});

test('dropdown scope selection commits the pending draft without a location sidebar', async () => {
  const building = addFloor();
  const router = await mount(propertyUrl);
  await userEvent.type(await screen.findByLabelText('Tìm mã phòng'), '101');
  expect(
    screen.queryByRole('button', { name: 'Chọn vị trí' }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('combobox', { name: 'Tòa nhà' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'B1 · Tòa nhà A' }),
  );
  await userEvent.click(screen.getByRole('combobox', { name: 'Tầng' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'F1 · Upper floor' }),
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain(`roomFloorId=${floorId}`),
  );
  expect(router.state.location.search).toContain(
    `roomBuildingId=${building.id}`,
  );
  expect(router.state.location.search).toContain('roomQ=101');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('drawer dismissal discards a draft, while browser navigation keeps the existing guard', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  await userEvent.click(
    (await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' }))[0],
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  await userEvent.type(
    await screen.findByRole('textbox', { name: 'Loại phòng' }),
    ' draft',
  );
  await router.navigate(-1);
  const guard = within(await screen.findByRole('alertdialog'));
  await userEvent.click(guard.getByRole('button', { name: 'Ở lại' }));
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(mockRooms[0].typeLabel).toBe('Standard');
});

test('a read-only preview has no mutation actions', async () => {
  mockRooms.push({ ...room, status: 'available' });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`, 'cashier');
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  );
  expect(preview.getByText('Standard')).toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Chỉnh sửa phòng' }),
  ).not.toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Ngưng hoạt động' }),
  ).not.toBeInTheDocument();
});

test('occupied previews do not offer a generic lifecycle status change', async () => {
  mockRooms.push({ ...room, status: 'occupied' });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  );
  expect(
    preview.queryByRole('button', { name: 'Ngưng hoạt động' }),
  ).not.toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Kích hoạt lại' }),
  ).not.toBeInTheDocument();
});

test('a late detail response cannot replace another preview identity', async () => {
  const otherId = '123e4567-e89b-42d3-a456-426614174002';
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = vi.fn();
  server.use(
    http.get(
      `*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`,
      async () => {
        requested();
        await pending;

        return HttpResponse.json({ ...room, typeLabel: 'Old identity' });
      },
    ),
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, otherId)}`, () =>
      HttpResponse.json({
        ...room,
        id: otherId,
        code: 'OTHER',
        typeLabel: 'Current identity',
      }),
    ),
  );
  const router = await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await waitFor(() => expect(requested).toHaveBeenCalled());
  await router.navigate(`${propertyUrl}&roomPreviewId=${otherId}`);
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng OTHER' }),
  );
  expect(preview.getByText('Current identity')).toBeInTheDocument();
  release();
  await waitFor(() =>
    expect(preview.queryByText('Old identity')).not.toBeInTheDocument(),
  );
});

test('history opening a preview dismisses an untouched creation overlay instead of stacking forms', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  expect(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  ).toBeInTheDocument();
  await router.navigate(`${propertyUrl}&roomPreviewId=${roomId}`);
  expect(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

test('a direct preview closes with replace and retains its committed criteria', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(
    `${propertyUrl}&roomStatus=available&roomPreviewId=${roomId}`,
  );
  await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' });
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(router.state.historyAction).toBe('REPLACE');
  expect(router.state.location.search).toContain('roomStatus=available');
  expect(router.state.location.search).not.toContain('roomPreviewId');
});
