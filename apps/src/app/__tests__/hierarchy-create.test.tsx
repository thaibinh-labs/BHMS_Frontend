import { act, fireEvent, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import {
  buildingPath,
  createCases,
  mount,
  p,
} from '@/app/__tests__/hierarchy-harness';
import { apiRoutes } from '@/lib/api-routes';
import { mockBuildings, mockFloors } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

test.each(createCases)(
  '$noun creation opens a modal and retains the filtered list after success',
  async ({ noun, path, collection }) => {
    const initial = `${path}${path.includes('?') ? '&' : '?'}q=MODAL&status=active&page=2`;
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (
        request.method === 'POST' &&
        new URL(request.url).pathname === collection()
      )
        writes();
    });
    const router = await mount(initial);
    if (noun === 'tòa nhà')
      await waitFor(() =>
        expect(router.state.location.search).toContain(
          'structureBuildingQ=MODAL',
        ),
      );
    const opener = await screen.findByRole('button', {
      name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
    });
    const before = router.state.location;
    await userEvent.click(opener);
    const dialog = within(
      await screen.findByRole('dialog', { name: `Tạo ${noun}` }),
    );
    expect(router.state.location).toBe(before);
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    expect(dialog.getByLabelText(`Mã ${noun}`)).toHaveFocus();
    expect(writes).not.toHaveBeenCalled();
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'MODAL');
    await userEvent.type(dialog.getByLabelText(`Tên ${noun}`), 'Modal created');
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(router.state.location).toBe(before);
    expect(writes).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    expect(await screen.findByLabelText(`Mã ${noun}`)).toHaveValue('');
    await userEvent.type(screen.getByLabelText(`Mã ${noun}`), 'Discard');
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Đóng' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    server.events.removeAllListeners();
  },
);

test.each(createCases)(
  '$noun committed creation stays blocked without recovery controls or repeated writes',
  async ({ noun, path, collection }) => {
    let saved = false;
    let failRefresh = true;
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (
        request.method === 'POST' &&
        new URL(request.url).pathname === collection()
      ) {
        saved = true;
        writes();
      }
    });
    server.use(
      http.get(`*${collection()}`, () => {
        if (saved && failRefresh)
          return HttpResponse.json({ title: 'Unavailable' }, { status: 503 });
      }),
    );
    const router = await mount(path);
    await userEvent.click(
      await screen.findByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'RECOVER');
    await userEvent.type(
      dialog.getByLabelText(`Tên ${noun}`),
      'Committed creation',
    );
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await screen.findByText(
      'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
    );
    expect(dialog.getByRole('button', { name: `Tạo ${noun}` })).toBeDisabled();
    fireEvent.submit(dialog.getByRole('form'));
    expect(writes).toHaveBeenCalledTimes(1);
    failRefresh = false;
    await userEvent.click(dialog.getByRole('button', { name: 'Đóng' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(writes).toHaveBeenCalledTimes(1);
    expect(
      `${router.state.location.pathname}${router.state.location.search}`,
    ).toBe(path);
    server.events.removeAllListeners();
  },
);

test.each(createCases)(
  '$noun create command is absent for read-only actors',
  async ({ noun, path }) => {
    await mount(path, 'cashier');
    await screen.findByRole('heading', { level: 1 });
    expect(
      screen.queryByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    ).not.toBeInTheDocument();
  },
);

test('Floor invalid integer/range inputs produce Vietnamese errors without writes', async () => {
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname ===
        apiRoutes.floors.collection(p, mockBuildings[0].id)
    )
      writes();
  });
  await mount(buildingPath());
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo tầng' }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Mã tầng'), 'INVALID');
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Invalid order');

  for (const value of ['abc', '1.5', '-1', '2147483648']) {
    fireEvent.change(dialog.getByLabelText('Thứ tự hiển thị'), {
      target: { value },
    });
    await userEvent.click(dialog.getByRole('button', { name: 'Tạo tầng' }));
    expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveFocus();
    expect(dialog.getByRole('alert')).toBeInTheDocument();
    expect(writes).not.toHaveBeenCalled();
  }

  server.events.removeAllListeners();
});

test.each(createCases)(
  '$noun saving blocks modal dismissal and duplicate creation',
  async ({ noun, path, collection }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const writes = vi.fn();
    server.use(
      http.post(`*${collection()}`, async ({ request }) => {
        writes();
        const values = (await request.json()) as Record<string, unknown>;
        await gate;

        return HttpResponse.json({
          id: crypto.randomUUID(),
          propertyId: p,
          buildingId: mockBuildings[0].id,
          address: null,
          description: null,
          displayOrder: null,
          ...values,
          status: 'active',
          version: 1,
        });
      }),
    );
    await mount(path);
    await userEvent.click(
      await screen.findByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'PENDING');
    await userEvent.type(
      dialog.getByLabelText(`Tên ${noun}`),
      'Pending creation',
    );
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
    expect(
      dialog.getByRole('button', { name: 'Đóng hộp thoại' }),
    ).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Đóng' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    fireEvent.submit(dialog.getByRole('form'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(writes).toHaveBeenCalledTimes(1);
    await act(async () => release());
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
);

test('Floor creation remains committed without recovery controls when the parent detail refresh fails', async () => {
  let saved = false;
  let failRefresh = true;
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname ===
        apiRoutes.floors.collection(p, mockBuildings[0].id)
    ) {
      saved = true;
      writes();
    }
  });
  server.use(
    http.get(`*${apiRoutes.buildings.detail(p, mockBuildings[0].id)}`, () => {
      if (saved && failRefresh)
        return HttpResponse.json({ title: 'Unavailable' }, { status: 503 });
    }),
  );
  await mount(buildingPath());
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo tầng' }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Mã tầng'), 'PARENT-FAIL');
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Committed floor');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo tầng' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(dialog.getByLabelText('Mã tầng')).toHaveValue('PARENT-FAIL');
  expect(writes).toHaveBeenCalledTimes(1);
  failRefresh = false;
  await userEvent.click(dialog.getByRole('button', { name: 'Đóng' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(writes).toHaveBeenCalledTimes(1);
  expect(mockFloors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'PARENT-FAIL', name: 'Committed floor' }),
    ]),
  );
  server.events.removeAllListeners();
});
