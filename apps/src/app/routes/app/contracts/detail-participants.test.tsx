import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent } from '@/testing/test-utils';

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

  test('editing a person with nothing changed cannot be saved', async () => {
    seed();
    const bodies = collect();
    const { user } = await mount(tab);

    await screen.findByText('Nguyễn Văn An');
    await openEdit(user, 'Nguyễn Văn An');
    const dialog = within(await screen.findByRole('dialog'));
    const save = dialog.getByRole('button', { name: 'Lưu' });
    expect(save).toBeDisabled();

    await user.click(dialog.getByRole('checkbox', { name: 'Ở tại phòng' }));
    expect(save).toBeEnabled();
    await user.click(dialog.getByRole('checkbox', { name: 'Ở tại phòng' }));
    expect(save).toBeDisabled();
    expect(bodies).toHaveLength(0);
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
