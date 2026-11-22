import { within } from '@testing-library/react';

import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRooms,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  mockContracts,
  resetContractFixtures,
} from '@/testing/mocks/contract-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { resetTenantFixtures } from '@/testing/mocks/tenant-handlers';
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
    expect(
      await screen.findByRole('tab', { name: 'Điều khoản' }),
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

    await user.click(await screen.findByRole('combobox', { name: 'Phòng' }));
    await user.click(await screen.findByRole('option', { name: /101/ }));
    expect(screen.getByLabelText('Tiền thuê (VND)')).toHaveValue('3500000');

    await user.click(
      screen.getByRole('combobox', { name: 'Người đứng tên chính' }),
    );
    await user.click(
      await screen.findByRole('option', { name: /Nguyễn Văn An/ }),
    );

    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Tạo hợp đồng' }));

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
        agreedDepositAmount: null,
      },
    });
    expect(mockContracts).toHaveLength(1);
  });
});

describe('participants', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=nguoi-tham-gia`;

  test('plans a member and an occupant, then saves them as one replace', async () => {
    seed();
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT' && request.url.endsWith('/participants'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(tab);

    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('Đứng tên chính')).toBeInTheDocument();
    expect(screen.getByText('0 / 2 người ở')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu người tham gia' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('combobox', { name: 'Thêm người ở' }));
    await user.click(
      await screen.findByRole('option', { name: /Trần Thị Đào/ }),
    );
    expect(screen.getByText('1 / 2 người ở')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Thêm thành viên' }));
    await user.click(
      await screen.findByRole('option', { name: /Trần Thị Đào/ }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Lưu người tham gia' }),
    );
    expect(
      await screen.findByText('Đã lưu người tham gia.'),
    ).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        primaryContractHolderTenantId: '60000000-0000-4000-8000-000000000001',
        coTenantIds: ['60000000-0000-4000-8000-000000000002'],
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

  test('moving the primary role leaves exactly one primary holder', async () => {
    seed({ coTenantIds: ['60000000-0000-4000-8000-000000000002'] });
    const { user } = await mount(tab);

    await screen.findByText('Trần Thị Đào');
    await user.click(
      screen.getByRole('button', { name: 'Đặt làm người đứng tên chính' }),
    );

    expect(screen.getAllByText('Đứng tên chính')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Đặt làm người đứng tên chính' }),
    ).toBeInTheDocument();
  });

  test('a Contract that is not a draft shows the participants read only', async () => {
    seed({ status: 'pending_signature' });
    await mount(tab);

    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Lưu người tham gia' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/chỉ sửa được khi hợp đồng còn là bản nháp/),
    ).toBeInTheDocument();
  });
});

describe('contract detail', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;

  test('a draft with complete terms is submitted and taken back', async () => {
    seed();
    const { user } = await mount(detail);

    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(screen.getByText(/Hợp đồng chưa giữ phòng/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Gửi ký' }));
    expect(await screen.findByText('Chờ ký')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quay lại bản nháp' }));
    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(mockContracts[0].version).toBe(3);
  });

  test('missing terms are listed and block the submit', async () => {
    seed({ billingDay: null, chargeStartBasis: null });
    await mount(detail);

    expect(
      await screen.findByText('Còn thiếu điều khoản để gửi ký'),
    ).toBeInTheDocument();
    const alert = screen
      .getAllByRole('alert')
      .find((candidate) =>
        candidate.textContent?.includes('Còn thiếu điều khoản để gửi ký'),
      );
    if (!alert) throw new Error('The missing-terms alert is not shown.');
    const missing = within(alert);
    expect(missing.getByText('Ngày chốt')).toBeInTheDocument();
    expect(missing.getByText('Cách tính tiền')).toBeInTheDocument();
    expect(missing.queryByText('Tiền cọc thỏa thuận')).not.toBeInTheDocument();
  });

  test('a Contract of another Property is not found', async () => {
    seed({ propertyId: fixtureIds.propertyB });
    await mount(detail);

    expect(await screen.findByText(/không tìm thấy/i)).toBeInTheDocument();
  });
});
