import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { businessToday } from '@/lib/business-date';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen } from '@/testing/test-utils';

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
