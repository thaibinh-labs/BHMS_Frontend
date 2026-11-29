import { within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import { businessToday } from '@/lib/business-date';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRoles,
  mockRooms,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  mockContracts,
  resetContractFixtures,
} from '@/testing/mocks/contract-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import {
  mockTenants,
  resetTenantFixtures,
} from '@/testing/mocks/tenant-handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
const list = `/app/contracts?propertyId=${P}`;
const holderId = '60000000-0000-4000-8000-000000000001';
let unmount: (() => void) | undefined;

beforeEach(() => {
  resetAccessFixtures();
  resetTenantFixtures();
  resetContractFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
  server.events.removeAllListeners();
});

const mount = async (path = list, account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  unmount = view.unmount;

  return { router: view.router, user: userEvent.setup() };
};

const seed = (overrides: Partial<(typeof mockContracts)[number]> = {}) => {
  const room = {
    id: '50000000-0000-4000-8000-000000000001',
    propertyId: P,
    code: '101',
    typeLabel: 'Standard',
    area: null,
    currentRentalAmount: '3000000',
    capacity: 2,
    buildingId: null,
    floorId: null,
    status: 'available' as const,
    version: 1,
  };
  mockRooms.push(room);
  const contract = {
    id: '70000000-0000-4000-8000-000000000001',
    propertyId: P,
    code: 'HD-TRO01-0001',
    status: 'draft' as const,
    version: 1,
    createdAt: '2026-11-22T03:00:00Z',
    roomId: room.id,
    startDate: '2026-12-01',
    plannedEndDate: null,
    primaryContractHolderTenantId: holderId,
    holderTenantId: holderId,
    rentAmount: 3000000,
    billingDay: 5,
    chargeStartBasis: 'contract_start' as const,
    agreedDepositAmount: 3000000,
    textTerms: null,
    note: null,
    ...overrides,
  };
  mockContracts.push(contract);

  return contract;
};

describe('contract list', () => {
  test('tells an empty Property from a filtered result', async () => {
    const { user } = await mount();

    expect(await screen.findByText('Chưa có hợp đồng')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Mã hợp đồng'), 'HD-9');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(
      await screen.findByText('Không có hợp đồng phù hợp'),
    ).toBeInTheDocument();
  });

  test('lists a Contract with its status and opens its detail', async () => {
    seed();
    const { user, router } = await mount();

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách hợp đồng' }),
    );
    expect(table.getByText('HD-TRO01-0001')).toBeInTheDocument();
    expect(table.getByText('Nháp')).toBeInTheDocument();
    expect(table.getByText(/Nguyễn Văn An/)).toBeInTheDocument();

    await user.click(table.getByRole('link', { name: 'HD-TRO01-0001' }));
    // The detail is its own lazy page, so its first load in this file is a cold import.
    expect(
      await screen.findByRole('tab', { name: 'Điều khoản' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(
      '/app/contracts/70000000-0000-4000-8000-000000000001',
    );
  });

  test('keeps the holder name out of the URL and the request line', async () => {
    seed();
    const urls: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/contracts/search')) urls.push(request.url);
    });
    const { user, router } = await mount();
    await screen.findByRole('table', { name: 'Danh sách hợp đồng' });

    await user.type(screen.getByLabelText('Tên người đứng tên'), 'Nguyễn');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    await screen.findByRole('table', { name: 'Danh sách hợp đồng' });

    expect(router.state.location.search).toBe(`?propertyId=${P}`);
    for (const url of urls) expect(new URL(url).search).toBe('');
  });

  test('a reader without contract.manage cannot start a draft', async () => {
    const { router } = await mount(
      `/app/contracts/new?propertyId=${P}`,
      'manager',
    );

    expect(
      await screen.findByRole('heading', { name: 'Tạo hợp đồng' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Tạo hợp đồng' }),
    ).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/contracts/new');
  });
});

describe('create draft', () => {
  const pickRoom = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole('button', { name: /Chọn phòng/ }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(await dialog.findByRole('button', { name: 'Chọn 101' }));
  };

  const pickHolder = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
      screen.getByRole('button', { name: /Chọn người đứng tên/ }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      await dialog.findByRole('button', { name: 'Chọn Nguyễn Văn An' }),
    );
  };

  test('creates a draft with the Room price as the starting rent and opens it', async () => {
    mockRooms.push({
      id: '50000000-0000-4000-8000-000000000001',
      propertyId: P,
      code: '101',
      typeLabel: 'Standard',
      area: null,
      currentRentalAmount: '3500000',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'available',
      version: 1,
    });
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/contracts'))
        bodies.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });
    });
    const { user, router } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);
    expect(screen.getByLabelText('Tiền thuê (VND)')).toHaveValue('3500000');
    // The deposit starts as one month of rent.
    expect(screen.getByLabelText('Tiền cọc thỏa thuận (VND)')).toHaveValue(
      '3500000',
    );

    await pickHolder(user);

    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    expect((await screen.findAllByText(/^HD-.+-0001$/)).length).toBeGreaterThan(
      0,
    );
    expect(router.state.location.pathname).toMatch(
      /^\/app\/contracts\/[0-9a-f-]{36}$/,
    );
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({
      key: expect.any(String),
      body: {
        startDate: '2026-12-01',
        rentAmount: 3500000,
        billingDay: null,
        agreedDepositAmount: 3500000,
      },
    });
    expect(mockContracts).toHaveLength(1);
    // The holder is saved as the first occupant, so the overview is the next screen.
    await vi.waitFor(() =>
      expect(mockContracts[0].occupants).toEqual([
        {
          tenantId: '60000000-0000-4000-8000-000000000001',
          plannedStartDate: '2026-12-01',
        },
      ]),
    );
  });

  test('a holder who does not live there is not saved as an occupant', async () => {
    mockRooms.push({
      id: '50000000-0000-4000-8000-000000000001',
      propertyId: P,
      code: '101',
      typeLabel: 'Standard',
      area: null,
      currentRentalAmount: '3500000',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'available',
      version: 1,
    });
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);
    await pickHolder(user);
    await user.click(
      screen.getByRole('checkbox', { name: 'Người này cũng ở tại phòng' }),
    );
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await vi.waitFor(() => expect(mockContracts).toHaveLength(1));
    expect(mockContracts[0].occupants ?? []).toEqual([]);
  });

  test('the summary says what is missing, and the deposit follows the rent until it is set', async () => {
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    const summary = within(
      await screen.findByRole('region', { name: 'Tóm tắt' }),
    );
    expect(summary.getByText('Ngày thu tiền')).toBeInTheDocument();
    expect(summary.getAllByText('Chưa nhập').length).toBeGreaterThan(0);
    expect(summary.getAllByText('Chưa chọn').length).toBeGreaterThan(0);

    const deposit = screen.getByLabelText('Tiền cọc thỏa thuận (VND)');
    await user.type(screen.getByLabelText('Tiền thuê (VND)'), '3200000');
    expect(deposit).toHaveValue('3200000');
    await user.click(screen.getByRole('button', { name: '2 tháng tiền thuê' }));
    expect(deposit).toHaveValue('6400000');
    await user.type(screen.getByLabelText('Tiền thuê (VND)'), '0');
    // Once set by hand, the deposit stays.
    expect(deposit).toHaveValue('6400000');
    await user.click(screen.getByRole('button', { name: 'Không cọc' }));
    expect(deposit).toHaveValue('0');
    expect(summary.getByText('Không cọc')).toBeInTheDocument();
  });

  test('the room modal searches by code and keeps the choice on the field', async () => {
    seed();
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await user.click(await screen.findByRole('button', { name: /Chọn phòng/ }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Tất cả' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.type(dialog.getByLabelText('Tìm theo mã phòng'), 'zzz');
    expect(
      await dialog.findByText('Không có phòng phù hợp'),
    ).toBeInTheDocument();
    await user.clear(dialog.getByLabelText('Tìm theo mã phòng'));
    await user.click(await dialog.findByRole('button', { name: 'Chọn 101' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Phòng 101/ }),
    ).toBeInTheDocument();
  });

  test('the period shows years, months and days once both dates are set', async () => {
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await user.type(await screen.findByLabelText('Ngày bắt đầu'), '2026-12-01');
    expect(screen.getByText('Không thời hạn')).toBeInTheDocument();
    await user.type(
      screen.getByLabelText('Ngày kết thúc dự kiến'),
      '2028-02-15',
    );
    expect(
      (await screen.findAllByText('1 năm 2 tháng 15 ngày')).length,
    ).toBeGreaterThan(0);
  });

  test('a Room with a Contract in force says the new one can only be signed later', async () => {
    seed({
      id: '70000000-0000-4000-8000-000000000002',
      code: 'HD-TRO01-0002',
      status: 'active',
      startDate: '2026-01-01',
      plannedEndDate: '2026-12-31',
    });
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);

    expect(
      await screen.findByText(/Phòng đang có HD-TRO01-0002 hiệu lực/),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    expect(
      await screen.findByText(/Ngày bắt đầu không sau ngày kết thúc dự kiến/),
    ).toBeInTheDocument();
  });
});

describe('participants', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=nguoi-tham-gia`;

  const openEdit = async (
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) => {
    await user.click(screen.getByRole('button', { name: `Sửa ${name}` }));
  };

  const collect = () => {
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT' && request.url.endsWith('/participants'))
        bodies.push(await request.clone().json());
    });

    return bodies;
  };

  test('adds people from a modal in one replace, as occupants who do not sign', async () => {
    seed();
    const bodies = collect();
    const { user } = await mount(tab);

    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('0 / 2 người ở')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Lưu/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Thêm người' }));
    const dialog = within(await screen.findByRole('dialog'));
    // Someone already in the contract cannot be picked twice.
    expect(
      await dialog.findByRole('checkbox', { name: /Nguyễn Văn An/ }),
    ).toBeDisabled();
    expect(dialog.getByText(/Đã tham gia/)).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Thêm người' })).toBeDisabled();

    await user.click(
      await dialog.findByRole('checkbox', { name: /Trần Thị Đào/ }),
    );
    expect(dialog.getByText('Đã chọn 1 · còn 1 chỗ')).toBeInTheDocument();
    // Selecting again from the row unticks it.
    await user.click(dialog.getByText('Trần Thị Đào'));
    expect(dialog.getByText('Đã chọn 0 · còn 2 chỗ')).toBeInTheDocument();
    await user.click(dialog.getByText('Trần Thị Đào'));
    await user.click(dialog.getByRole('button', { name: 'Thêm 1 người' }));

    await vi.waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('1 / 2 người ở')).toBeInTheDocument();
    expect(screen.getByText('Người ở cùng')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        primaryContractHolderTenantId: '60000000-0000-4000-8000-000000000001',
        coTenantIds: [],
        occupants: [
          {
            tenantId: '60000000-0000-4000-8000-000000000002',
            plannedStartDate: '2026-12-01',
          },
        ],
        version: 1,
      },
    ]);
    expect(mockContracts[0].version).toBe(2);
  });

  test('editing a person saves that change alone', async () => {
    seed();
    const bodies = collect();
    const { user } = await mount(tab);

    await screen.findByText('Nguyễn Văn An');
    await openEdit(user, 'Nguyễn Văn An');
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('checkbox', { name: 'Ở tại phòng' }));
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    expect(await screen.findByText('1 / 2 người ở')).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });

  test('moving the primary role leaves exactly one primary holder', async () => {
    seed({ coTenantIds: ['60000000-0000-4000-8000-000000000002'] });
    const { user } = await mount(tab);

    await screen.findByText('Trần Thị Đào');
    await openEdit(user, 'Trần Thị Đào');
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      dialog.getByRole('radio', { name: 'Người đứng tên chính' }),
    );
    expect(
      dialog.getByText('Người đứng tên hiện tại sẽ thành đồng thuê.'),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    await vi.waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(await screen.findAllByText('Người đứng tên chính')).toHaveLength(1);
    // The previous holder stays on as a co-tenant.
    expect(screen.getByText('Người đồng thuê')).toBeInTheDocument();
  });

  test('a person who only lives there is always listed as living there', async () => {
    seed({ coTenantIds: ['60000000-0000-4000-8000-000000000002'] });
    const { user } = await mount(tab);

    await screen.findByText('Trần Thị Đào');
    await openEdit(user, 'Trần Thị Đào');
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByRole('checkbox', { name: 'Ở tại phòng' }),
    ).not.toBeChecked();
    await user.click(dialog.getByRole('radio', { name: 'Người ở cùng' }));
    expect(dialog.getByRole('checkbox', { name: 'Ở tại phòng' })).toBeChecked();
    expect(
      dialog.getByRole('checkbox', { name: 'Ở tại phòng' }),
    ).toBeDisabled();
  });

  test('removing a person asks first and then saves', async () => {
    seed({ coTenantIds: ['60000000-0000-4000-8000-000000000002'] });
    const bodies = collect();
    const { user } = await mount(tab);

    await screen.findByText('Trần Thị Đào');
    await user.click(screen.getByRole('button', { name: 'Gỡ Trần Thị Đào' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByText('Gỡ Trần Thị Đào khỏi hợp đồng?'),
    ).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
    await user.click(dialog.getByRole('button', { name: 'Gỡ' }));

    await vi.waitFor(() =>
      expect(screen.queryByText('Trần Thị Đào')).not.toBeInTheDocument(),
    );
    expect(bodies).toHaveLength(1);
  });

  test('a stale list is explained inside the modal with a reload', async () => {
    seed({ coTenantIds: ['60000000-0000-4000-8000-000000000002'] });
    const { user } = await mount(tab);

    await screen.findByText('Trần Thị Đào');
    await user.click(screen.getByRole('button', { name: 'Gỡ Trần Thị Đào' }));
    const dialog = within(await screen.findByRole('dialog'));
    // Someone else saves first.
    mockContracts[0].version += 1;
    await user.click(dialog.getByRole('button', { name: 'Gỡ' }));

    expect(
      await dialog.findByText('Danh sách vừa thay đổi'),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Tải lại' }));
    await vi.waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  test('a standing deposit locks the people and says why', async () => {
    seed({
      deposits: [
        {
          id: '80000000-0000-4000-8000-000000000001',
          amount: 3000000,
          collectedOn: '2026-11-20',
          method: 'cash',
          reference: null,
          status: 'collected',
          voidReason: null,
          voidedAt: null,
          recordedAt: '2026-11-20T03:00:00Z',
        },
      ],
    });
    await mount(tab);

    expect(
      await screen.findByText(
        /Đã thu tiền cọc nên người tham gia đang bị khóa/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm người' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Sửa / }),
    ).not.toBeInTheDocument();
  });

  test('a Contract that is not a draft shows the participants read only', async () => {
    seed({ status: 'pending_signature' });
    await mount(tab);

    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm người' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/chỉ sửa được khi hợp đồng còn là bản nháp/),
    ).toBeInTheDocument();
  });
});

describe('deposit', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=tien-coc`;
  const standing = (
    overrides: Partial<
      NonNullable<(typeof mockContracts)[number]['deposits']>[number]
    > = {},
  ) => ({
    id: '80000000-0000-4000-8000-000000000001',
    amount: 3000000,
    collectedOn: '2026-11-20',
    method: 'cash' as const,
    reference: null,
    status: 'collected' as const,
    voidReason: null,
    voidedAt: null,
    recordedAt: '2026-11-20T03:00:00Z',
    ...overrides,
  });

  test('records the deposit with the agreed amount and locks the terms', async () => {
    seed();
    const sent: { key: string | null; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/deposits'))
        sent.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });
    });
    const { user } = await mount(tab);

    expect(await screen.findByText('Chưa thu')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ghi nhận tiền cọc' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByLabelText('Số tiền (VND)')).toHaveValue('3000000');
    expect(dialog.getByLabelText('Số tiền (VND)')).toHaveAttribute('readonly');

    await user.click(dialog.getByRole('button', { name: 'Ghi nhận tiền cọc' }));

    expect((await screen.findAllByText('Đã thu')).length).toBeGreaterThan(0);
    expect(screen.getByText(/đang bị khóa/)).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    expect(sent[0].key).toEqual(expect.any(String));
    expect(sent[0].body).toEqual({
      amount: 3000000,
      collectedOn: businessToday(),
      method: 'cash',
      reference: null,
    });
    expect(
      screen.getByRole('button', { name: 'Hủy khoản cọc' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ghi nhận tiền cọc' }),
    ).not.toBeInTheDocument();
  });

  test('a bank transfer without a reference is stopped before any request', async () => {
    seed();
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/deposits')) sent.push(request.url);
    });
    const { user } = await mount(tab);

    await user.click(
      await screen.findByRole('button', { name: 'Ghi nhận tiền cọc' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('combobox', { name: 'Hình thức' }));
    await user.click(
      await screen.findByRole('option', { name: 'Chuyển khoản' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Ghi nhận tiền cọc' }));

    expect(
      await dialog.findByText('Chuyển khoản cần mã giao dịch.'),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  test('voiding a deposit needs a reason, keeps the record and unlocks the terms', async () => {
    seed({ deposits: [standing()] });
    const { user } = await mount(tab);

    await user.click(
      await screen.findByRole('button', { name: 'Hủy khoản cọc' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Hủy khoản cọc' }));
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    expect(mockContracts[0].deposits?.[0].status).toBe('collected');

    await user.type(dialog.getByLabelText('Lý do hủy'), 'Ghi sai số tiền');
    await user.click(dialog.getByRole('button', { name: 'Hủy khoản cọc' }));

    expect(await screen.findByText('Chưa thu')).toBeInTheDocument();
    expect(screen.getByText(/Đã hủy vì: Ghi sai số tiền/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ghi nhận tiền cọc' }),
    ).toBeInTheDocument();
  });

  test('a held deposit offers no void, refund or deduction', async () => {
    seed({
      status: 'active',
      deposits: [standing({ status: 'held' })],
    });
    await mount(tab);

    expect((await screen.findAllByText('Đang giữ')).length).toBeGreaterThan(0);
    expect(
      screen.getByText('Tiền cọc được giữ, chưa hoàn hoặc trừ.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Hủy khoản cọc|Ghi nhận|hoàn|trừ/ }),
    ).not.toBeInTheDocument();
  });

  test('the terms show the locked fields while a deposit stands', async () => {
    seed({ deposits: [standing()] });
    const { user } = await mount(
      `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=dieu-khoan`,
    );

    await user.click(
      await screen.findByRole('button', { name: 'Sửa điều khoản' }),
    );
    expect(screen.getByLabelText('Tiền thuê (VND)')).toHaveAttribute(
      'readonly',
    );
    expect(screen.getByLabelText('Tiền cọc thỏa thuận (VND)')).toHaveAttribute(
      'readonly',
    );
  });
});

describe('terms', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=dieu-khoan`;

  test('saving the terms sends the version and shows no invalid-form error', async () => {
    seed({ billingDay: null, chargeStartBasis: null });
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT' && /\/contracts\/[^/]+$/.test(request.url))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(tab);

    await user.click(
      await screen.findByRole('button', { name: 'Sửa điều khoản' }),
    );
    await user.type(screen.getByLabelText('Ngày thu tiền hàng tháng'), '5');
    await user.click(screen.getByRole('button', { name: 'Lưu điều khoản' }));

    await vi.waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ billingDay: 5, version: 1 });
    expect(screen.queryByText('Thông tin chưa hợp lệ')).not.toBeInTheDocument();
  });

  test('a term the submit needs and that is empty says so', async () => {
    seed({ billingDay: null, chargeStartBasis: null });
    await mount(tab);

    expect(
      (await screen.findAllByText(/Chưa nhập · Cần trước khi gửi ký/)).length,
    ).toBe(2);
    expect(screen.getByText('Bằng 1 tháng tiền thuê')).toBeInTheDocument();
  });
});

describe('deposit list', () => {
  test('lists deposits of the Property with their status and links to the Contract', async () => {
    seed({
      deposits: [
        {
          id: '80000000-0000-4000-8000-000000000001',
          amount: 3000000,
          collectedOn: '2026-11-20',
          method: 'bank_transfer',
          reference: 'FT123',
          status: 'voided',
          voidReason: 'Ghi sai',
          voidedAt: '2026-11-21T03:00:00Z',
          recordedAt: '2026-11-20T03:00:00Z',
        },
      ],
    });
    await mount(`/app/contracts?propertyId=${P}&view=deposits`);

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách tiền cọc' }),
    );
    expect(table.getByText('HD-TRO01-0001')).toBeInTheDocument();
    expect(table.getByText('FT123')).toBeInTheDocument();
    expect(table.getByText('Chuyển khoản')).toBeInTheDocument();
    expect(table.getByText('Đã hủy')).toBeInTheDocument();
    expect(table.getByText('Ghi sai')).toBeInTheDocument();
  });

  test('a Cashier lands on the deposits and cannot create a Contract', async () => {
    const cashier = mockRoles.find((role) => role.name === 'CashierAccountant');
    cashier?.capabilities.push('contract.read', 'deposit.record');
    seed();
    await mount(`/app/contracts?propertyId=${P}`, 'cashier');

    expect(
      await screen.findByRole('search', { name: 'Tìm tiền cọc' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Tạo hợp đồng' }),
    ).not.toBeInTheDocument();
  });
});

describe('files', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=tep`;
  const pdfBytes = () => new TextEncoder().encode('%PDF-1.4 test').buffer;
  const stored = (n: number) => ({
    id: `90000000-0000-4000-8000-00000000000${n}`,
    contentType: 'application/pdf',
    size: 2400000,
    uploadedAt: '2026-11-21T03:00:00Z',
    bytes: pdfBytes(),
  });

  test('adds a PDF as the raw body and lists it', async () => {
    seed();
    const sent: { type: string | null; length: number }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/attachments'))
        sent.push({
          type: request.headers.get('Content-Type'),
          length: (await request.clone().arrayBuffer()).byteLength,
        });
    });
    const { user } = await mount(tab);

    expect(await screen.findByText('0 / 5 tệp')).toBeInTheDocument();
    await user.upload(
      screen.getByTestId('contract-file-input'),
      new File([pdfBytes()], 'hop-dong.pdf', { type: 'application/pdf' }),
    );

    expect(await screen.findByText('1 / 5 tệp')).toBeInTheDocument();
    expect(screen.getByText(/Tệp 1 \(PDF, /)).toBeInTheDocument();
    expect(sent).toEqual([
      { type: 'application/octet-stream', length: pdfBytes().byteLength },
    ]);
  });

  test('a file of the wrong type is stopped before any request', async () => {
    seed();
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/attachments')) sent.push(request.url);
    });
    await mount(tab);
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(
      await screen.findByTestId('contract-file-input'),
      new File(['text'], 'ghi-chu.txt', { type: 'text/plain' }),
    );

    expect(await screen.findByText(/Chỉ nhận ảnh/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  test('the sixth file is refused and the add control is disabled', async () => {
    seed({ attachments: [1, 2, 3, 4, 5].map(stored) });
    await mount(tab);

    expect(await screen.findByText('5 / 5 tệp')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/Đã đủ 5 tệp/).length).toBeGreaterThan(0);
  });

  test('removing a file asks first and then frees the slot', async () => {
    seed({ attachments: [stored(1)] });
    const { user } = await mount(tab);

    await user.click(await screen.findByRole('button', { name: 'Gỡ tệp 1' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(mockContracts[0].attachments).toHaveLength(1);
    await user.click(dialog.getByRole('button', { name: 'Gỡ' }));

    expect(await screen.findByText('0 / 5 tệp')).toBeInTheDocument();
    expect(mockContracts[0].attachments).toHaveLength(0);
  });

  test('an ended Contract keeps the files readable and read only', async () => {
    seed({ status: 'ended', attachments: [stored(1)] });
    await mount(tab);

    expect(await screen.findByText('1 / 5 tệp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tải về tệp 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Gỡ tệp 1' }),
    ).not.toBeInTheDocument();
  });
});

describe('activation', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;
  const ready = (overrides: Parameters<typeof seed>[0] = {}) =>
    seed({
      status: 'pending_signature',
      startDate: '2026-11-01',
      occupants: [{ tenantId: holderId, plannedStartDate: '2026-11-01' }],
      deposits: [
        {
          id: '80000000-0000-4000-8000-000000000001',
          amount: 3000000,
          collectedOn: '2026-11-02',
          method: 'cash',
          reference: null,
          status: 'collected',
          voidReason: null,
          voidedAt: null,
          recordedAt: '2026-11-02T03:00:00Z',
        },
      ],
      ...overrides,
    });

  test('lists what is left to do, where it is fixed, and numbers the tabs', async () => {
    seed({ status: 'pending_signature' });
    const { user } = await mount(detail);

    expect(await screen.findByText('Có ít nhất 1 người ở')).toBeInTheDocument();
    expect(screen.getByText('Đã thu tiền cọc')).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: /Tiền cọc.*việc còn lại/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ký và kích hoạt' }),
    ).toBeDisabled();
    expect(screen.getByText('Còn 2 việc trước khi ký')).toBeInTheDocument();
    // The task names its tab; there is no extra link between tabs.
    expect(
      screen.queryByRole('button', { name: /^Đến / }),
    ).not.toBeInTheDocument();

    // A participant problem is fixed in the draft, so that task offers the way back.
    await user.click(screen.getByRole('button', { name: 'Mở lại để sửa' }));
    expect(await screen.findByText('Nháp')).toBeInTheDocument();
  });

  test('signs and activates without a move-in, then confirms the move-in later', async () => {
    ready();
    const bodies: { url: string; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (/\/(activate|move-in)$/.test(request.url))
        bodies.push({ url: request.url, body: await request.clone().json() });
    });
    const { user } = await mount(detail);

    expect(await screen.findByText('Đã đủ điều kiện')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ký và kích hoạt' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(await screen.findByText('Đang hiệu lực')).toBeInTheDocument();
    expect(screen.getByText('Chờ dọn vào')).toBeInTheDocument();
    expect(bodies[0].body).toEqual({
      signedOn: businessToday(),
      moveInDate: null,
      version: 1,
    });
    expect(mockContracts[0].deposits?.[0].status).toBe('held');

    await user.click(screen.getByRole('button', { name: 'Xác nhận dọn vào' }));
    const moveIn = within(await screen.findByRole('dialog'));
    await user.click(moveIn.getByRole('button', { name: 'Xác nhận dọn vào' }));

    await vi.waitFor(() =>
      expect(screen.queryByText('Chờ dọn vào')).not.toBeInTheDocument(),
    );
    expect(bodies[1].body).toEqual({ moveInDate: businessToday(), version: 2 });
    expect(mockRooms[0].status).toBe('occupied');
  });

  test('activates and moves everyone in on the same day', async () => {
    ready();
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/activate'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('radio', { name: 'Rồi' }));
    // The panel shows the Room's change before the click.
    const after = within(
      dialog.getByRole('region', { name: 'Sau khi xác nhận' }),
    );
    expect(after.getByText('Đang có người ở')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(await screen.findByText('Đang hiệu lực')).toBeInTheDocument();
    expect(bodies).toEqual([
      { signedOn: businessToday(), moveInDate: businessToday(), version: 1 },
    ]);
    expect(mockRooms[0].status).toBe('occupied');
    expect(
      screen.queryByText(/phòng đang chờ dọn vào/),
    ).not.toBeInTheDocument();
  });

  test('a signed date before the start is stopped before any request', async () => {
    ready({ startDate: '2026-12-01' });
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/activate')) sent.push(request.url);
    });
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(
      await dialog.findByText('Không được trước ngày bắt đầu hợp đồng.'),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  test('losing the Room to another Contract leaves the Contract pending and says so', async () => {
    ready();
    server.use(
      http.post('*/contracts/:contractId/activate', () =>
        HttpResponse.json(
          {
            title: 'Không thể hoàn tất yêu cầu.',
            code: 'lifecycle_conflict',
            detail: 'Phòng vừa được hợp đồng khác giữ.',
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(
      await dialog.findByText('Chưa kích hoạt được hợp đồng'),
    ).toBeInTheDocument();
    expect(mockContracts[0].status).toBe('pending_signature');
  });

  test('another active Contract on the Room blocks the Room task and is linked', async () => {
    ready();
    seed({
      id: '70000000-0000-4000-8000-000000000002',
      code: 'HD-TRO01-0002',
      status: 'active',
    });
    await mount(detail);

    expect(await screen.findByText(/Phòng 101 chưa trống/)).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'Mở HD-TRO01-0002' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ký và kích hoạt' }),
    ).toBeDisabled();
  });
});

describe('cancel and close', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;
  const held = {
    id: '80000000-0000-4000-8000-000000000001',
    amount: 3000000,
    collectedOn: '2026-11-02',
    method: 'cash' as const,
    reference: null,
    status: 'held' as const,
    voidReason: null,
    voidedAt: null,
    recordedAt: '2026-11-02T03:00:00Z',
  };

  const choose = async (
    user: ReturnType<typeof userEvent.setup>,
    name: RegExp,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  test('cancels a draft with a required reason and keeps it for lookup', async () => {
    seed();
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/cancel'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await choose(user, /Hủy hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Hủy hợp đồng' }));
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    expect(bodies).toHaveLength(0);

    await user.type(dialog.getByLabelText('Lý do'), 'Khách đổi ý');
    await user.click(dialog.getByRole('button', { name: 'Hủy hợp đồng' }));

    expect(await screen.findByText('Đã hủy')).toBeInTheDocument();
    expect(bodies).toEqual([{ reason: 'Khách đổi ý', version: 1 }]);
    expect(screen.getByText('Khách đổi ý')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm thao tác trang' }),
    ).not.toBeInTheDocument();
  });

  test('a standing deposit blocks the cancel and points to the deposit', async () => {
    seed({ deposits: [{ ...held, status: 'collected' }] });
    const { user } = await mount(detail);

    await choose(user, /Hủy hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Cần hủy khoản cọc trước')).toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: 'Hủy hợp đồng' }),
    ).not.toBeInTheDocument();

    expect(
      dialog.queryByRole('button', { name: 'Mở tab Tiền cọc' }),
    ).not.toBeInTheDocument();
    expect(mockContracts[0].status).toBe('draft');
  });

  test('closes an active Contract, returns the Room and keeps the deposit held', async () => {
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: '2026-11-05',
      occupantsActive: true,
      deposits: [held],
    });
    mockRooms[0].status = 'occupied';
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/close'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(/Tiền cọc đang giữ/)).toBeInTheDocument();
    expect(
      dialog.getByText('Chưa có dữ liệu công nợ ở bản này.'),
    ).toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: /hoàn|trừ/ }),
    ).not.toBeInTheDocument();

    await user.click(dialog.getByRole('radio', { name: 'Ngừng cho thuê' }));
    await user.type(dialog.getByLabelText('Lý do'), 'Hết thuê');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(await screen.findByText('Đã kết thúc')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        actualEndDate: businessToday(),
        roomTarget: 'inactive',
        reason: 'Hết thuê',
        version: 1,
      },
    ]);
    expect(mockRooms[0].status).toBe('inactive');
    expect(mockContracts[0].deposits?.[0].status).toBe('held');
  });

  test('a Contract nobody moved into cannot take the Room out of service', async () => {
    seed({ status: 'active', startDate: '2026-11-01', deposits: [held] });
    mockRooms[0].status = 'pending_move_in';
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByRole('radio', { name: 'Ngừng cho thuê' }),
    ).toBeDisabled();
    expect(
      dialog.getByText('Chưa ai dọn vào nên sẽ không ghi nhận lượt ở nào.'),
    ).toBeInTheDocument();

    await user.type(dialog.getByLabelText('Lý do'), 'Không dọn vào');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(await screen.findByText('Đã kết thúc')).toBeInTheDocument();
    expect(mockRooms[0].status).toBe('available');
    expect(mockContracts[0].occupantStatus).toBe('cancelled');
  });

  test('an end date before the move-in day is stopped before any request', async () => {
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: businessToday(),
      occupantsActive: true,
      deposits: [held],
    });
    mockRooms[0].status = 'occupied';
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/close')) sent.push(request.url);
    });
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      dialog.getByRole('button', { name: /Chọn ngày kết thúc/ }),
    );
    await user.keyboard('{ArrowLeft}{ArrowLeft}{Enter}');
    await user.type(dialog.getByLabelText('Lý do'), 'Sai ngày');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(
      await dialog.findByText(
        /Không được trước ngày bắt đầu hoặc ngày dọn vào/,
      ),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });
});

describe('tenant and room views', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const living = () =>
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: '2026-11-05',
      occupantsActive: true,
      occupants: [{ tenantId: an, plannedStartDate: '2026-11-01' }],
    });

  const chooseAction = async (
    user: ReturnType<typeof userEvent.setup>,
    name: RegExp,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  test('the Tenant lists its Contracts by group with their stays', async () => {
    living();
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    // The profile is the default tab and the header says where the Tenant lives.
    expect(
      await screen.findByText(/Đang ở phòng 101 theo HD-TRO01-0001/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Vai trò hợp đồng')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: /Lịch sử ở/ }),
    ).not.toBeInTheDocument();

    await user.click(await screen.findByRole('tab', { name: 'Hợp đồng' }));
    expect(
      await screen.findByRole('heading', { name: 'Đang hiệu lực' }),
    ).toBeInTheDocument();
    const link = await screen.findByRole('link', { name: 'HD-TRO01-0001' });
    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining(
        '/app/contracts/70000000-0000-4000-8000-000000000001',
      ),
    );
    expect(screen.getByText('Người đứng tên chính')).toBeInTheDocument();
    // The stay sits inside its Contract.
    expect(await screen.findByText('Đang ở')).toBeInTheDocument();
  });

  test('the stays failing keeps the Contracts and its own retry', async () => {
    living();
    server.use(
      http.get('*/tenants/:tenantId/occupancies', () =>
        HttpResponse.json(
          { title: 'Lỗi', code: 'unexpected_error' },
          { status: 500 },
        ),
      ),
    );
    await mount(`/app/tenants/${an}?propertyId=${P}&tab=hop-dong`);

    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Tải lại lượt ở' }),
    ).toBeInTheDocument();
  });

  test('a reader without contract.read gets no Contract tabs', async () => {
    living();
    const manager = mockRoles.find((role) => role.name === 'Manager');
    manager?.capabilities.splice(
      manager.capabilities.indexOf('contract.read'),
      1,
    );
    await mount(`/app/tenants/${an}?propertyId=${P}`, 'manager');

    await screen.findAllByText('Nguyễn Văn An');
    expect(
      screen.queryByRole('tab', { name: /Hợp đồng/ }),
    ).not.toBeInTheDocument();
  });

  test('a Tenant in an active Contract cannot be deactivated, and can after it ends', async () => {
    living();
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, /Ngừng hoạt động/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Chuyển đi');
    await user.click(dialog.getByRole('button', { name: 'Ngừng hoạt động' }));

    expect(
      await dialog.findByText(/đang là thành viên của hợp đồng đang hiệu lực/),
    ).toBeInTheDocument();
    await user.click(
      dialog.getByRole('button', { name: 'Xem vai trò hợp đồng' }),
    );
    // The button takes the user to the Contracts tab, where the roles are listed.
    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toBeInTheDocument();
    expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
      'active',
    );
    mockContracts[0].status = 'ended';
    await chooseAction(user, /Ngừng hoạt động/);
    const retry = within(await screen.findByRole('dialog'));
    await user.type(retry.getByLabelText('Lý do'), 'Chuyển đi');
    await user.click(retry.getByRole('button', { name: 'Ngừng hoạt động' }));
    await vi.waitFor(() =>
      expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
        'inactive',
      ),
    );

    await chooseAction(user, /Kích hoạt lại/);
    const again = within(await screen.findByRole('dialog'));
    await user.type(again.getByLabelText('Lý do'), 'Quay lại');
    await user.click(again.getByRole('button', { name: 'Kích hoạt lại' }));
    await vi.waitFor(() =>
      expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
        'active',
      ),
    );
  });

  test('the Room shows its occupant count as a number and its Contract history', async () => {
    living();
    await mount(
      `/app/properties/${P}/rooms/50000000-0000-4000-8000-000000000001?propertyId=${P}`,
    );

    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toHaveAttribute(
      'href',
      expect.stringContaining(
        '/app/contracts/70000000-0000-4000-8000-000000000001',
      ),
    );
    expect(screen.queryByText('Chưa có dữ liệu')).not.toBeInTheDocument();
    // The Contracts of the Room are grouped; one in force sits under its own heading.
    expect(
      screen.getByRole('heading', { name: 'Đang hiệu lực' }),
    ).toBeInTheDocument();
  });
});

describe('contract detail', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;

  const planned = {
    occupants: [
      {
        tenantId: '60000000-0000-4000-8000-000000000001',
        plannedStartDate: '2026-12-01',
      },
    ],
  };

  test('a draft that is complete is submitted and taken back', async () => {
    seed(planned);
    const { user } = await mount(detail);

    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(screen.getByText(/Hợp đồng chưa giữ phòng/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Chốt và gửi ký' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(/bị khóa để in và ký/)).toBeInTheDocument();
    expect(mockContracts[0].status).toBe('draft');
    await user.click(dialog.getByRole('button', { name: 'Chốt và gửi ký' }));
    expect(await screen.findByText('Chờ ký')).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Mở lại để sửa' }),
    );
    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(mockContracts[0].version).toBe(3);
  });

  test('open tasks of the draft block the submit and say why', async () => {
    seed({ billingDay: null, chargeStartBasis: null });
    await mount(detail);

    expect(await screen.findByText('Ngày thu tiền')).toBeInTheDocument();
    expect(screen.getByText('Cách tính tiền')).toBeInTheDocument();
    expect(screen.getByText('Có ít nhất 1 người ở')).toBeInTheDocument();
    expect(screen.getByText('Còn 3 việc ở bản nháp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Chốt và gửi ký' }),
    ).toBeDisabled();
    // The deposit belongs to the next stage, so the draft is not told to do it yet.
    expect(screen.getByText('Đã thu tiền cọc')).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: /Tiền cọc.*việc còn lại/ }),
    ).not.toBeInTheDocument();
  });

  test('a Contract of another Property is not found', async () => {
    seed({ propertyId: fixtureIds.propertyB });
    await mount(detail);

    expect(await screen.findByText(/không tìm thấy/i)).toBeInTheDocument();
  });
});
