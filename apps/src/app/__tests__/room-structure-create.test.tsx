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
import {
  fixtureIds,
  mockRooms,
  mockBuildings,
  mockFloors,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import {
  choosePageAction,
  screen,
  userEvent,
  waitFor,
} from '@/testing/test-utils';

test('Building-context creation rejects a missing Floor without losing the draft or sending POST', async () => {
  const building = addFloor();
  let posts = 0;
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      posts += 1;

      return HttpResponse.json({}, { status: 400 });
    }),
  );
  await mount(`${propertyUrl}&roomBuildingId=${building.id}`);
  const create = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(create).toBeEnabled());
  await userEvent.click(create);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'KEEP');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(
    await dialog.findByText(
      'Chọn đầy đủ tòa nhà và tầng, hoặc chọn phòng độc lập.',
    ),
  ).toBeInTheDocument();
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('KEEP');
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9 223 372 036 854 775 807',
  );
  expect(posts).toBe(0);
});

test('workspace creation uses applied location and retains URL after a filtered-out create', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&roomBuildingId=${building.id}&roomFloorId=${floorId}&roomQ=nomatch`,
  );
  const open = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(open).toBeEnabled());
  const before = router.state.location.search;
  await userEvent.click(open);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  expect(dialog.getByRole('combobox', { name: 'Tòa nhà' })).toHaveTextContent(
    building.name,
  );
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toHaveTextContent(
    'Upper floor',
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'NEW');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(router.state.location.search).toBe(before);
  expect(mockRooms.find((item) => item.code === 'NEW')).toMatchObject({
    buildingId: building.id,
    floorId,
    currentRentalAmount: '9223372036854775807',
  });
  expect(
    screen.queryByRole('link', { name: 'Xem phòng vừa tạo' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('0 phòng phù hợp')).toBeInTheDocument();
});

test('Structure opens Floor Detail for versioned edit/lifecycle and preserves its return context', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=${floorId}`,
  );
  const detail = await screen.findByRole('link', { name: 'Chi tiết tầng F1' });
  expect(
    screen.queryByRole('button', { name: 'Chỉnh sửa tầng' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Thêm thao tác tầng F1' }),
  ).not.toBeInTheDocument();
  const original = router.state.location.search;
  await userEvent.click(detail);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa tầng' }),
  );
  const editor = within(
    await screen.findByRole('dialog', { name: 'Chỉnh sửa tầng' }),
  );
  await userEvent.clear(editor.getByLabelText('Tên tầng'));
  await userEvent.type(editor.getByLabelText('Tên tầng'), 'Edited floor');
  await userEvent.click(editor.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockFloors[0]).toMatchObject({ name: 'Edited floor', version: 2 });
  await choosePageAction('Ngưng hoạt động tầng');
  const lifecycle = within(
    await screen.findByRole('dialog', { name: 'Ngưng hoạt động tầng' }),
  );
  await userEvent.type(lifecycle.getByLabelText('Lý do'), 'Synthetic closure');
  await userEvent.click(lifecycle.getByRole('checkbox'));
  await userEvent.click(lifecycle.getByRole('button', { name: 'Xác nhận' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockFloors[0]).toMatchObject({ status: 'inactive', version: 3 });
  await router.navigate(-1);
  await screen.findByRole('link', { name: 'Chi tiết tầng F1' });
  expect(router.state.location.search).toBe(original);
});

test('committed create recovery retries reads without replaying its POST', async () => {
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
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), '101');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(dialog.getByLabelText('Giá thuê hiện tại (VND)'), '100');
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  const recovery = await screen.findByRole('button', {
    name: 'Tải lại dữ liệu đã lưu',
  });
  await waitFor(() => expect(recovery).toBeEnabled());
  expect(dialog.getByRole('button', { name: 'Tạo phòng' })).toBeDisabled();
  readable = true;
  await userEvent.click(recovery);
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(write).toHaveBeenCalledOnce();
});

test('explicit location modes preserve unrelated fields and require both selections', async () => {
  const building = addFloor();
  let posts = 0;
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      posts++;

      return HttpResponse.json({}, { status: 400 });
    }),
  );
  await mount(propertyUrl);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  expect(dialog.getByRole('radio', { name: /Phòng độc lập/ })).toBeChecked();
  expect(
    dialog.queryByRole('combobox', { name: 'Tòa nhà' }),
  ).not.toBeInTheDocument();
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'KEEP');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.click(
    dialog.getByRole('radio', { name: /Phòng thuộc tòa nhà/ }),
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(
    await dialog.findByText('Chọn tòa nhà để tiếp tục.'),
  ).toBeInTheDocument();
  expect(posts).toBe(0);
  await userEvent.click(dialog.getByRole('combobox', { name: 'Tòa nhà' }));
  await userEvent.click(
    await screen.findByRole('option', {
      name: `${building.code} · ${building.name}`,
    }),
  );
  await userEvent.click(dialog.getByRole('combobox', { name: 'Tầng' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'F1 · Upper floor' }),
  );
  await userEvent.click(dialog.getByRole('radio', { name: /Phòng độc lập/ }));
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('KEEP');
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9 223 372 036 854 775 807',
  );
  await userEvent.click(
    dialog.getByRole('radio', { name: /Phòng thuộc tòa nhà/ }),
  );
  expect(dialog.getByRole('combobox', { name: 'Tòa nhà' })).toHaveTextContent(
    'Chọn tòa nhà',
  );
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toBeDisabled();
});

test('a Building without Floors preserves the Room draft and offers no nested creation', async () => {
  const building = mockBuildings[0];
  await mount(`${propertyUrl}&roomBuildingId=${building.id}`);
  const open = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(open).toBeEnabled());
  await userEvent.click(open);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'DRAFT');
  await dialog.findByText(/Tòa nhà chưa có tầng đang hoạt động/);
  expect(
    dialog.queryByRole('button', { name: 'Thêm tầng cho tòa nhà này' }),
  ).not.toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('DRAFT');
  expect(mockRooms).toHaveLength(0);
  expect(mockFloors).toHaveLength(0);
});
