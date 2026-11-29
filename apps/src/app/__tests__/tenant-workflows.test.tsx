import { fireEvent, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import { businessToday } from '@/features/tenants/api/tenant-contracts';
import { ageOn } from '@/features/tenants/components/tenant-detail';
import { apiRoutes } from '@/lib/api-routes';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import {
  mockTenants,
  resetTenantFixtures,
} from '@/testing/mocks/tenant-handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
const list = `/app/tenants?propertyId=${P}`;
let unmount: (() => void) | undefined;

beforeEach(() => {
  resetAccessFixtures();
  // Tests grant Tenant write and sensitive-read authority explicitly.
  const manager = mockRoles.find((role) => role.name === 'Manager')!;
  manager.capabilities = manager.capabilities.filter(
    (key) => key !== 'tenant.manage' && key !== 'tenant.sensitive.read',
  );
  resetTenantFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
  // A request listener from one test must not read the bodies of the next test's requests.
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

const table = () =>
  screen.findByRole('table', { name: 'Danh sách người thuê' });

describe('search list', () => {
  test('lists the Property Tenants and searches from the POST body only', async () => {
    const searches: { url: string; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.includes('/tenants/search'))
        searches.push({
          url: request.url,
          body: await request.clone().json(),
        });
    });
    const { user, router } = await mount();

    const rows = within(await table());
    expect(rows.getByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(rows.getByText('Trần Thị Đào')).toBeInTheDocument();
    expect(rows.getByText('Chưa cung cấp')).toBeInTheDocument();
    expect(rows.getAllByText('Đang hoạt động')).toHaveLength(2);
    expect(screen.queryByText('Lê Hoàng Phúc')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Họ và tên'), 'dao');
    await user.type(screen.getByLabelText('Số giấy tờ'), ' ');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));

    expect(await screen.findByText('Trần Thị Đào')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.queryByText('Nguyễn Văn An')).not.toBeInTheDocument(),
    );
    expect(searches.at(-1)?.body).toEqual({
      fullName: 'dao',
      phone: null,
      documentNumber: null,
      page: 1,
      pageSize: 20,
    });
    for (const { url } of searches) expect(new URL(url).search).toBe('');
    expect(router.state.location.search).toBe(`?propertyId=${P}`);

    server.events.removeAllListeners();
  });

  test('tells no matches apart from an empty Property, and clears the search', async () => {
    const { user } = await mount();
    await table();

    await user.type(screen.getByLabelText('Số điện thoại'), '09');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Số điện thoại cần ít nhất 3 chữ số.',
    );

    await user.type(screen.getByLabelText('Số điện thoại'), '999');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(
      await screen.findByText('Không tìm thấy người thuê phù hợp'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xóa tìm kiếm' }));
    expect(
      within(await table()).getByText('Nguyễn Văn An'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Số điện thoại')).toHaveValue('');

    mockTenants.length = 0;
    unmount?.();
    await mount();
    expect(await screen.findByText('Chưa có người thuê')).toBeInTheDocument();
  });

  test('hides the document number criterion without tenant.sensitive.read', async () => {
    await mount(list, 'manager');

    await table();
    expect(screen.getByLabelText('Số điện thoại')).toBeInTheDocument();
    expect(screen.queryByLabelText('Số giấy tờ')).not.toBeInTheDocument();
  });

  test('shows the forbidden state without tenant.read', async () => {
    const cashier = mockRoles.find(
      (role) => role.name === 'CashierAccountant',
    )!;
    cashier.capabilities = cashier.capabilities.filter(
      (key) => key !== 'tenant.read',
    );
    await mount(list, 'cashier');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không có quyền truy cập',
    );
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  test('offers a retry after a failed search, and shows the rate-limit wait', async () => {
    let failures = 2;
    server.use(
      http.post(`*${apiRoutes.tenants.search(':propertyId')}`, () =>
        failures-- > 0
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(
              { code: 'http_error' },
              { status: 429, headers: { 'Retry-After': '42' } },
            ),
      ),
    );
    const { user } = await mount();

    await user.click(
      await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 5000 }),
    );
    expect(
      (await screen.findAllByText('Hãy chờ 42 giây trước khi thử lại.')).length,
    ).toBeGreaterThan(0);
  });

  test('asks for a Property in the all-Properties scope', async () => {
    await mount('/app/tenants?scope=all');

    expect(await screen.findByText('Chọn một khu trọ')).toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });
});

describe('detail', () => {
  const an = '60000000-0000-4000-8000-000000000001';

  test('opens from the list and shows the whole profile with tenant.sensitive.read', async () => {
    const { user, router } = await mount();

    await user.click(
      within(await table()).getByRole('link', { name: 'Nguyễn Văn An' }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${an}`);
    expect(router.state.location.search).toBe(`?propertyId=${P}`);
    expect(screen.getByText('Nam')).toBeInTheDocument();
    expect(screen.getByText('CCCD')).toBeInTheDocument();
    expect(
      screen.getByText(`01/04/1999 · ${ageOn('1999-04-01')} tuổi`),
    ).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Thị Bình · Mẹ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '0901 234 567' })).toHaveAttribute(
      'href',
      'tel:0901 234 567',
    );
    // The document number is masked until the user asks to see it.
    expect(screen.queryByText('079099000123')).not.toBeInTheDocument();
    expect(screen.getByText('•••• 0123')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện số giấy tờ' }));
    expect(screen.getByText('079099000123')).toBeInTheDocument();
    // Visible but not provided is said so; it is not hidden.
    expect(screen.getByText('Địa chỉ thường trú')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa cung cấp').length).toBeGreaterThan(0);
    // The Contracts and the stays are tabs of their own, apart from the profile.
    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Liên hệ',
      'Liên hệ khẩn cấp',
      'Thông tin cá nhân',
      'Giấy tờ tùy thân',
      'Tệp giấy tờ',
      'Ghi chú',
    ]);
  });

  test('leaves out sensitive fields the user cannot read', async () => {
    await mount(`/app/tenants/${an}?propertyId=${P}`, 'manager');

    expect(await screen.findByText('0901 234 567')).toBeInTheDocument();
    expect(screen.queryByText('079099000123')).not.toBeInTheDocument();
    expect(screen.queryByText('Ngày sinh')).not.toBeInTheDocument();
    expect(screen.queryByText('Giấy tờ tùy thân')).not.toBeInTheDocument();
    expect(screen.getByText('Thông tin cá nhân')).toBeInTheDocument();
  });

  test('a Tenant of another Property and an invalid id both show not found', async () => {
    await mount(
      `/app/tenants/60000000-0000-4000-8000-000000000003?propertyId=${P}`,
    );
    expect(
      await screen.findByText('Không tìm thấy dữ liệu'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lê Hoàng Phúc')).not.toBeInTheDocument();

    unmount?.();
    await mount(`/app/tenants/not-a-uuid?propertyId=${P}`);
    expect(
      await screen.findByText(
        'Người thuê không hợp lệ hoặc không thuộc khu trọ này.',
      ),
    ).toBeInTheDocument();
  });
});

describe('create', () => {
  const create = `/app/tenants/new?propertyId=${P}`;
  const collection = `*${apiRoutes.tenants.collection(':propertyId')}`;
  const submit = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole('button', { name: 'Tạo người thuê' }));
  const grantManage = () =>
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');

  /** Records create requests, answers with `responses` first, then lets the mock API answer. */
  const recordCreates = (...responses: Response[]) => {
    const sent: { key: string | null; body: unknown }[] = [];
    server.use(
      http.post(collection, async ({ request }) => {
        sent.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });

        return responses.shift();
      }),
    );

    return sent;
  };

  test('needs only the full name, then opens the new Tenant', async () => {
    const sent = recordCreates();
    const { user, router } = await mount();

    await user.click(
      await screen.findByRole('link', { name: 'Tạo người thuê' }),
    );
    await submit(user);
    expect(router.state.location.pathname).toBe('/app/tenants/new');
    expect(
      (await screen.findAllByText('Thông tin này là bắt buộc.')).length,
    ).toBeGreaterThan(0);
    expect(screen.getByLabelText('Họ và tên')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText('Họ và tên')).toHaveFocus();
    expect(sent).toHaveLength(0);

    await user.type(screen.getByLabelText('Họ và tên'), '  Phạm Thị Mới ');
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Phạm Thị Mới' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(
      /^\/app\/tenants\/[\da-f-]{36}$/,
    );
    expect(sent).toHaveLength(1);
    expect(sent[0].key).toMatch(/^[\da-f-]{36}$/);
    expect(sent[0].body).toEqual({
      fullName: 'Phạm Thị Mới',
      phone: null,
      email: null,
      gender: null,
      dateOfBirth: null,
      permanentAddress: null,
      occupation: null,
      workplaceOrSchool: null,
      note: null,
      emergencyContact: null,
      identityDocument: null,
    });
  });

  test('hides sensitive inputs without tenant.sensitive.read and sends none', async () => {
    grantManage();
    const sent = recordCreates();
    const { user } = await mount(create, 'manager');

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    expect(screen.getByLabelText('Số điện thoại')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Họ và tên người liên hệ'),
    ).toBeInTheDocument();
    for (const label of ['Ngày sinh', 'Địa chỉ thường trú', 'Số giấy tờ'])
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent[0].body).toMatchObject({
      dateOfBirth: null,
      permanentAddress: null,
      identityDocument: null,
    });
  });

  test('is forbidden without tenant.manage, and the list offers no create action', async () => {
    await mount(list, 'manager');
    await table();
    expect(
      screen.queryByRole('link', { name: 'Tạo người thuê' }),
    ).not.toBeInTheDocument();

    unmount?.();
    await mount(create, 'manager');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không có quyền truy cập',
    );
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
  });

  test('re-checks authority before the write', async () => {
    grantManage();
    const sent = recordCreates();
    const { user } = await mount(create, 'manager');
    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');

    mockRoles.find((role) => role.name === 'Manager')!.capabilities.pop();
    await submit(user);

    // The refreshed access removes the page's authority, so the form gives way.
    expect(await screen.findByText('Không có quyền truy cập')).toBeVisible();
    expect(sent).toHaveLength(0);
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
  });

  test('warns about a possible duplicate phone before create, without blocking it', async () => {
    const sent = recordCreates();
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await user.type(screen.getByLabelText('Số điện thoại'), '0901234567');
    await submit(user);

    expect(
      await screen.findByText('Số điện thoại có thể đã tồn tại'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Mở Nguyễn Văn An (tab mới)' }),
    ).toHaveAttribute('target', '_blank');
    expect(sent).toHaveLength(0);

    await submit(user);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  test('shows a duplicate document on its field and offers a search by that number', async () => {
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Trùng');
    await user.click(screen.getByRole('combobox', { name: 'Loại giấy tờ' }));
    await user.click(await screen.findByRole('option', { name: 'CCCD' }));
    await user.type(screen.getByLabelText('Số giấy tờ'), '079099000123');
    await submit(user);

    expect(
      await screen.findByText('Số giấy tờ này đã tồn tại.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Số giấy tờ')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await user.click(
      screen.getByRole('button', { name: 'Tìm theo số giấy tờ này' }),
    );
    expect(
      await screen.findByRole('link', { name: 'Mở Nguyễn Văn An (tab mới)' }),
    ).toBeInTheDocument();
  });

  test('maps a server field error to its field and shows an unmapped one on the form', async () => {
    recordCreates(
      HttpResponse.json(
        {
          code: 'validation_failed',
          errors: {
            'EmergencyContact.Phone': ['Số liên hệ không hợp lệ.'],
            Unknown: ['Lỗi không gắn với trường nào.'],
          },
        },
        { status: 400 },
      ),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    const message = await screen.findByText('Số liên hệ không hợp lệ.', {
      selector: 'p',
    });
    expect(
      screen.getByLabelText('Số điện thoại người liên hệ'),
    ).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
    expect(
      screen.getByText('Lỗi không gắn với trường nào.', { selector: 'li' }),
    ).toBeInTheDocument();
  });

  test('picks dates with the shared date picker', async () => {
    const sent = recordCreates();
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await user.click(screen.getByRole('button', { name: 'Chọn ngày sinh' }));
    await user.click(await screen.findByRole('button', { name: 'Hôm nay' }));
    expect(screen.getByLabelText('Ngày sinh')).toHaveValue(businessToday());
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent[0].body).toMatchObject({ dateOfBirth: businessToday() });
  });

  test('shows a generic message when a 400 carries no field errors', async () => {
    recordCreates(
      HttpResponse.json({ code: 'validation_failed' }, { status: 400 }),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    expect(
      await screen.findByText('Kiểm tra lại thông tin rồi thử lại.', {
        selector: 'li',
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Họ và tên')).toBeEnabled();
  });

  test('shows the expired request on a lifecycle conflict and the retry time on 429', async () => {
    recordCreates(
      HttpResponse.json({ code: 'lifecycle_conflict' }, { status: 409 }),
      HttpResponse.json(
        { code: 'http_error' },
        { status: 429, headers: { 'Retry-After': '30' } },
      ),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);
    expect(
      await screen.findByText('Yêu cầu tạo đã hết hạn'),
    ).toBeInTheDocument();

    await submit(user);
    expect(
      (
        await screen.findAllByText(
          /Đã vượt giới hạn tạo người thuê\. Hãy chờ \d+ giây/,
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: 'Tạo người thuê' }),
    ).toBeDisabled();
  });

  test('locks the form on an unknown outcome and resends with the same Idempotency-Key', async () => {
    const sent = recordCreates(HttpResponse.json({}, { status: 503 }));
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    expect(
      await screen.findByText('Chưa rõ kết quả tạo người thuê'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Họ và tên')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Tạo người thuê' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Gửi lại yêu cầu' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(2);
    expect(sent[1].key).toBe(sent[0].key);
    expect(sent[1].body).toEqual(sent[0].body);
    expect(
      mockTenants.filter((tenant) => tenant.fullName === 'Mới'),
    ).toHaveLength(1);
  });
});

describe('edit', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const edit = `/app/tenants/${an}/edit?propertyId=${P}`;
  const detail = `/app/tenants/${an}?propertyId=${P}`;
  const resource = `*${apiRoutes.tenants.detail(':propertyId', ':tenantId')}`;
  const save = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole('button', { name: 'Lưu thay đổi' }));

  const recordUpdates = () => {
    const sent: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT' && request.url.includes('/tenants/'))
        sent.push(await request.clone().json());
    });

    return sent;
  };

  test('opens from the detail page, saves a change with a reason and returns to the detail', async () => {
    const sent = recordUpdates();
    const { user, router } = await mount(detail);

    await user.click(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    );
    const name = await screen.findByLabelText('Họ và tên');
    expect(name).toHaveValue('Nguyễn Văn An');
    expect(screen.getByLabelText('Số giấy tờ')).toHaveValue('079099000123');

    await user.clear(name);
    await user.type(name, 'Nguyễn Văn Bình');
    await user.type(screen.getByLabelText('Lý do'), '  Sửa tên  ');
    await save(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn Bình' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${an}`);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      fullName: 'Nguyễn Văn Bình',
      version: 1,
      reason: 'Sửa tên',
      identityDocument: { type: 'CCCD', number: '079099000123' },
    });
  });

  test('sends nothing when nothing changed', async () => {
    const sent = recordUpdates();
    const { user } = await mount(edit);

    await user.type(await screen.findByLabelText('Lý do'), 'Không đổi gì');
    const button = await screen.findByRole('button', { name: 'Lưu thay đổi' });

    expect(button).toBeDisabled();
    await user.click(button);
    expect(sent).toHaveLength(0);
  });

  test('requires a reason before sending', async () => {
    const sent = recordUpdates();
    const { user } = await mount(edit);

    const name = await screen.findByLabelText('Họ và tên');
    await user.type(name, ' Mới');
    await save(user);

    expect(
      (await screen.findAllByText('Thông tin này là bắt buộc.')).length,
    ).toBeGreaterThan(0);
    expect(sent).toHaveLength(0);
  });

  test('a stale version asks the user to reload', async () => {
    server.use(
      http.put(resource, () =>
        HttpResponse.json(
          { title: 'Xung đột', code: 'concurrency_conflict' },
          { status: 409 },
        ),
      ),
    );
    const { user } = await mount(edit);

    await user.type(await screen.findByLabelText('Họ và tên'), ' Mới');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa tên');
    await save(user);

    expect(
      await screen.findByText('Hồ sơ đã được thay đổi'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tải lại hồ sơ' }),
    ).toBeInTheDocument();
  });

  test('a duplicate document number is shown on the number field', async () => {
    const other = mockTenants.find((tenant) => tenant.id !== an)!;
    other.identityDocument = {
      type: 'CCCD',
      number: '111222333',
      issueDate: null,
      issuePlace: null,
    };
    const { user } = await mount(edit);

    const number = await screen.findByLabelText('Số giấy tờ');
    await user.clear(number);
    await user.type(number, '111222333');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa số giấy tờ');
    await save(user);

    expect(
      await screen.findByText('Số giấy tờ này đã tồn tại.'),
    ).toBeInTheDocument();
  });

  test('hides sensitive inputs without tenant.sensitive.read and sends them as null', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');
    const sent = recordUpdates();
    const { user } = await mount(edit, 'manager');

    const name = await screen.findByLabelText('Họ và tên');
    for (const label of ['Ngày sinh', 'Địa chỉ thường trú', 'Số giấy tờ'])
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    await user.type(name, ' Mới');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa tên');
    await save(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Mới/ }),
    ).toBeInTheDocument();
    expect(sent[0]).toMatchObject({
      dateOfBirth: null,
      permanentAddress: null,
      identityDocument: null,
    });
  });

  test('is forbidden without tenant.manage, and the detail offers no edit action', async () => {
    await mount(detail, 'manager');
    await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' });
    expect(
      screen.queryByRole('link', { name: 'Sửa người thuê' }),
    ).not.toBeInTheDocument();
  });
});

describe('linking', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const phuc = '60000000-0000-4000-8000-000000000003';
  const grantManage = () =>
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');

  const shareAn = () => {
    mockTenants
      .find((tenant) => tenant.id === an)!
      .propertyIds.push(fixtureIds.propertyB);
  };

  // Extra page actions sit in the overflow menu while the layout has no measured width.
  const chooseAction = async (
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: /^Thêm thao tác trang$/ }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  const linkPage = `/app/tenants/link?propertyId=${P}`;
  const linkTable = () =>
    screen.findByRole('table', { name: 'Người thuê có thể liên kết' });

  test('the list offers the Owner the link page', async () => {
    const { user, router } = await mount();

    await chooseAction(user, 'Liên kết người thuê có sẵn');

    expect(await linkTable()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/tenants/link');
  });

  test('the page lists the Tenants not linked here and links one', async () => {
    const { user, router } = await mount(linkPage);

    const rows = within(await linkTable());
    expect(rows.getByText('Lê Hoàng Phúc')).toBeInTheDocument();
    expect(rows.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();

    await user.click(
      rows.getByRole('button', {
        name: 'Liên kết Lê Hoàng Phúc với khu trọ này',
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lê Hoàng Phúc' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${phuc}`);
    expect(await screen.findByText('Hồ sơ dùng chung')).toBeInTheDocument();
  });

  test('typing narrows the list after a pause and sends the Property to leave out', async () => {
    const scoped: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/api/v1/tenants/search'))
        scoped.push(await request.clone().json());
    });
    const { user } = await mount(linkPage);
    await linkTable();

    await user.type(screen.getByLabelText('Họ và tên'), 'zzz');

    expect(
      await screen.findByText('Không tìm thấy người thuê phù hợp'),
    ).toBeInTheDocument();
    expect(scoped[0]).toMatchObject({ notLinkedToPropertyId: P });
    expect(scoped.at(-1)).toMatchObject({
      fullName: 'zzz',
      notLinkedToPropertyId: P,
    });
  });

  test('staff are not offered the link page', async () => {
    grantManage();
    await mount(linkPage, 'manager');

    expect(
      await screen.findByText('Không có quyền truy cập'),
    ).toBeInTheDocument();
  });

  test('staff with tenant.manage are not offered the link action', async () => {
    grantManage();
    await mount(list, 'manager');

    await table();
    expect(
      screen.getByRole('link', { name: 'Tạo người thuê' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Thêm thao tác trang$/ }),
    ).not.toBeInTheDocument();
  });

  test('ending a link returns to the list, where the Tenant no longer appears', async () => {
    shareAn();
    const { user, router } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, 'Kết thúc liên kết');
    const dialog = within(
      await screen.findByRole('dialog', {
        name: 'Kết thúc liên kết với khu trọ này',
      }),
    );
    await user.type(
      dialog.getByLabelText('Lý do (không bắt buộc)'),
      'Chuyển đi',
    );
    await user.click(dialog.getByRole('button', { name: 'Kết thúc liên kết' }));

    const rows = within(await table());
    expect(rows.getByText('Trần Thị Đào')).toBeInTheDocument();
    expect(rows.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/tenants');
    // The Tenant is no longer readable here, which must not read as a failed refresh.
    expect(await screen.findByText('Đã lưu thay đổi.')).toBeInTheDocument();
    expect(
      screen.queryByText(/Không thể xác thực lại dữ liệu/),
    ).not.toBeInTheDocument();
  });

  test('the last active link cannot be ended', async () => {
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, 'Kết thúc liên kết');
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Kết thúc liên kết' }));

    expect(
      await dialog.findByText(
        /Không kết thúc được liên kết: đây là liên kết đang hoạt động cuối cùng/,
      ),
    ).toBeInTheDocument();
  });

  test('a shared profile is read-only for staff and editable for the Owner', async () => {
    grantManage();
    shareAn();
    const detail = `/app/tenants/${an}?propertyId=${P}`;

    const staff = await mount(detail, 'manager');
    expect(await screen.findByText('Hồ sơ dùng chung')).toBeInTheDocument();
    // The action stays visible but blocked, with the reason on hand.
    expect(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByText('Chỉ Owner được sửa hồ sơ dùng chung.'),
    ).toBeInTheDocument();
    staff.router.navigate(`/app/tenants/${an}/edit?propertyId=${P}`);
    expect(
      await screen.findByText(/chỉ Owner được sửa hồ sơ\. Hãy nhờ Owner/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
    unmount?.();

    await mount(detail);
    expect(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    ).toBeInTheDocument();
  });
});

describe('attachments', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const detail = `/app/tenants/${an}?propertyId=${P}`;
  const png = (name = 'front.png') =>
    new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2])],
      name,
      { type: 'image/png' },
    );
  const choose = (side: 'front' | 'back', file: File) =>
    fireEvent.change(screen.getByTestId(`attachment-input-${side}`), {
      target: { files: [file] },
    });
  const puts: string[] = [];

  const recordPuts = () => {
    puts.length = 0;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT' && request.url.includes('/attachments/'))
        puts.push(request.url);
    });
  };

  const slot = (name: string) => within(screen.getByRole('group', { name }));

  test('the Owner adds a file to a side and sees it', async () => {
    recordPuts();
    await mount(detail);

    expect(
      await screen.findByRole('heading', { name: 'Mặt trước' }),
    ).toBeInTheDocument();
    expect(slot('Mặt trước').getByText('Chưa có tệp')).toBeInTheDocument();
    choose('front', png());

    expect(
      await screen.findByAltText('Xem trước Mặt trước'),
    ).toBeInTheDocument();
    expect(slot('Mặt trước').getByText(/Ảnh · 1 KB/)).toBeInTheDocument();
    expect(slot('Mặt sau').getByText('Chưa có tệp')).toBeInTheDocument();
    expect(puts).toHaveLength(1);
    expect(puts[0]).toContain('/attachments/front?version=1');
  });

  test('a file the server would refuse is stopped before any request', async () => {
    recordPuts();
    await mount(detail);
    await screen.findByRole('heading', { name: 'Mặt trước' });

    choose('front', new File(['<html>'], 'page.html', { type: 'text/html' }));

    expect(
      await screen.findByText(/Dùng ảnh JPEG, PNG, WebP, GIF, BMP, TIFF/),
    ).toBeInTheDocument();
    choose('back', new File([], 'empty.png', { type: 'image/png' }));
    expect(await screen.findByText('Tệp trống.')).toBeInTheDocument();
    expect(puts).toHaveLength(0);
  });

  test('removing a file asks first and then empties the side', async () => {
    const { user } = await mount(detail);
    await screen.findByRole('heading', { name: 'Mặt trước' });
    choose('front', png());
    await screen.findByAltText('Xem trước Mặt trước');

    await user.click(
      slot('Mặt trước').getByRole('button', { name: 'Xóa tệp' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Xóa tệp này?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Xóa tệp' }));

    expect(
      await slot('Mặt trước').findByText('Chưa có tệp'),
    ).toBeInTheDocument();
    expect(
      screen.queryByAltText('Xem trước Mặt trước'),
    ).not.toBeInTheDocument();
  });

  test('staff without sensitive read see no file panel', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');
    await mount(detail, 'manager');

    await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' });
    expect(
      screen.queryByRole('heading', { name: 'Mặt trước' }),
    ).not.toBeInTheDocument();
  });

  test('a shared profile shows its files to staff but offers no change', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage', 'tenant.sensitive.read');
    mockTenants
      .find((tenant) => tenant.id === an)!
      .propertyIds.push(fixtureIds.propertyB);
    await mount(detail, 'manager');

    expect(
      await screen.findByRole('heading', { name: 'Mặt trước' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
  });
});
