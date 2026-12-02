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

const fillCreate = async () => {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N1');
  await userEvent.type(
    dialog.getByLabelText('Loại phòng', { exact: true }),
    'Standard',
  );
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');

  return dialog;
};

test('successive creates retain defaults and reset identity without remounting the dialog', async () => {
  const router = await mount(`${propertyUrl}&roomQ=unmatched`);
  const original = router.state.location.search;
  const dialog = await fillCreate();
  const element = screen.getByRole('dialog');
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(screen.getByRole('dialog')).toBe(element);
  expect(dialog.getByLabelText('Mã phòng')).toHaveFocus();
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9 223 372 036 854 775 807',
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N2');
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N3');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockRooms.map((item) => item.code)).toEqual(['N1', 'N2', 'N3']);
  expect(new Set(mockRooms.map((item) => item.id)).size).toBe(3);
  expect(router.state.location.search).toBe(original);
});

test('continued create read recovery starts the next draft once and never repeats POST', async () => {
  let readable = false;
  const write = vi.fn();
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      write();

      return HttpResponse.json(room, { status: 201 });
    }),
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () =>
      readable
        ? HttpResponse.json(room)
        : HttpResponse.json({ code: 'unexpected_error' }, { status: 500 }),
    ),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  const recovery = await dialog.findByRole('button', {
    name: 'Tải lại dữ liệu đã lưu',
  });
  await waitFor(() => expect(recovery).toBeEnabled());
  expect(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  ).toBeDisabled();
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('N1');
  readable = true;
  await userEvent.click(recovery);
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(write).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('continuation retains an explicitly cleared location instead of restoring the original scope', async () => {
  const building = addFloor();
  await mount(
    `${propertyUrl}&roomBuildingId=${building.id}&roomFloorId=${floorId}`,
  );
  const create = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(create).toBeEnabled());
  const dialog = await fillCreate();
  await userEvent.click(dialog.getByRole('radio', { name: /Phòng độc lập/ }));
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(dialog.getByRole('radio', { name: /Phòng độc lập/ })).toBeChecked();
  expect(mockRooms[0].buildingId).toBeNull();
  expect(mockRooms[0].floorId).toBeNull();
});

test('a stale embedded edit preserves its draft and blocks another write', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const write = vi.fn();
  server.use(
    http.put(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () => {
      write();

      return HttpResponse.json(
        { code: 'concurrency_conflict' },
        { status: 409 },
      );
    }),
  );
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const input = await screen.findByRole('textbox', {
    name: 'Loại phòng',
  });
  await userEvent.type(input, ' draft');
  await userEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(input).toHaveValue('Standard draft');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('an uncertain create response never enables continuation or repeats its write', async () => {
  const write = vi.fn();
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      write();

      return HttpResponse.json({ id: roomId }, { status: 201 });
    }),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  await waitFor(() =>
    expect(
      dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
    ).toBeDisabled(),
  );
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('N1');
});

test('double clicking continuation cannot create the submitted Room twice', async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const write = vi.fn();
  server.use(
    http.post(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      async () => {
        write();
        await pending;
        mockRooms.push({ ...room, code: 'N1', status: 'available' });

        return HttpResponse.json({ ...room, code: 'N1' }, { status: 201 });
      },
    ),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.dblClick(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  ).toBeDisabled();
  release();
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(write).toHaveBeenCalledOnce();
  expect(mockRooms).toHaveLength(1);
});

test('embedded Floor creation uses the same Sheet and preserves the Room edit draft', async () => {
  const building = addFloor();
  mockRooms.push({
    ...room,
    buildingId: building.id,
    floorId,
    status: 'available',
  });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const type = await screen.findByRole('textbox', {
    name: 'Loại phòng',
  });
  await userEvent.clear(type);
  await userEvent.type(type, 'Kept draft');
  await userEvent.click(
    screen.getByRole('button', { name: 'Thêm tầng cho tòa nhà này' }),
  );
  const floor = within(await screen.findByRole('dialog', { name: 'Tạo tầng' }));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.type(floor.getByLabelText('Mã tầng'), 'DISCARD');
  await userEvent.click(floor.getByRole('button', { name: 'Hủy' }));
  expect(
    await screen.findByRole('textbox', { name: 'Loại phòng' }),
  ).toHaveValue('Kept draft');
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByRole('combobox', { name: 'Tầng' })).toHaveTextContent(
    'Upper floor',
  );
});
