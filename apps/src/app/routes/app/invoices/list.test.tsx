import { within } from '@testing-library/react';

import {
  list,
  mount,
  seedContract,
  seedInvoice,
} from '@/app/__tests__/invoice-harness';
import { businessToday } from '@/lib/business-date';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

describe('invoice list', () => {
  test('opens on the invoices of this month', async () => {
    seedInvoice();
    seedInvoice({
      code: null,
      status: 'draft',
      month: businessToday().slice(0, 7),
      settlementStatus: null,
      paid: 0,
    });
    const { router } = await mount();

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách hóa đơn' }),
    );
    expect(table.getAllByText('Nháp')).toHaveLength(2);
    expect(table.queryByText('INV-TRO01-1')).not.toBeInTheDocument();
    expect(router.state.location.search).toContain(
      `month=${businessToday().slice(0, 7)}`,
    );
    expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeVisible();
  });

  test('lists invoices by what is still owed, with drafts named as drafts', async () => {
    seedInvoice();
    seedInvoice({
      code: null,
      status: 'draft',
      roomCode: '102',
      settlementStatus: null,
      paid: 0,
      dueDate: '2099-01-01',
    });
    await mount(`${list}&month=2026-11`);

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách hóa đơn' }),
    );
    expect(table.getByText('INV-TRO01-1')).toBeInTheDocument();
    expect(table.getByText('Thanh toán một phần')).toBeInTheDocument();
    expect(table.getByText('Quá hạn')).toBeInTheDocument();
    expect(table.getAllByText('Nháp')).toHaveLength(2);
  });

  test('keeps the recipient name out of the URL', async () => {
    seedInvoice();
    seedInvoice({ recipientName: 'Trần Thị Đào', code: 'INV-TRO01-2' });
    const { user, router } = await mount(`${list}&month=2026-11`);

    await screen.findByText('INV-TRO01-2');
    await user.type(screen.getByLabelText('Người nhận'), 'Đào');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));

    expect(await screen.findByText('INV-TRO01-2')).toBeInTheDocument();
    expect(screen.queryByText('INV-TRO01-1')).not.toBeInTheDocument();
    expect(router.state.location.search).not.toContain('recipient');
    expect(decodeURIComponent(router.state.location.search)).not.toContain(
      'Đào',
    );
  });

  test('makes the month drafts and reports each Contract', async () => {
    const first = seedContract(1);
    seedContract(2);
    seedInvoice({
      contractId: first.id,
      month: businessToday().slice(0, 7),
      status: 'draft',
      code: null,
      settlementStatus: null,
    });
    const { user } = await mount();

    await screen.findByRole('table', { name: 'Danh sách hóa đơn' });
    await user.click(
      screen.getAllByRole('button', { name: 'Lập hóa đơn tháng' })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      await dialog.findByRole('checkbox', { name: /HD-TRO01-0001/ }),
    ).toBeChecked();
    expect(
      dialog.getByRole('checkbox', { name: /HD-TRO01-0002/ }),
    ).toBeChecked();
    expect(dialog.getByText('Đã chọn 2/2 hợp đồng')).toBeInTheDocument();
    // No billing period of the month before is finalized, so its arrears are missing.
    expect(await dialog.findByText(/Kỳ .* chưa chốt/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lập nháp' }));

    expect(
      await dialog.findByText('Tháng này đã có hóa đơn.'),
    ).toBeInTheDocument();
    expect(dialog.getByText('Đã lập nháp')).toBeInTheDocument();
    expect(mockInvoices).toHaveLength(2);
  });

  test('asks for at least one Contract', async () => {
    seedContract(1);
    const { user } = await mount();

    await user.click(
      (await screen.findAllByRole('button', { name: 'Lập hóa đơn tháng' }))[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    await dialog.findByRole('checkbox', { name: /HD-TRO01-0001/ });
    await user.click(
      dialog.getByRole('checkbox', { name: 'Chọn tất cả hợp đồng' }),
    );
    expect(dialog.getByText('Đã chọn 0/1 hợp đồng')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lập nháp' }));

    expect(
      await dialog.findByText('Chọn ít nhất một hợp đồng.'),
    ).toBeInTheDocument();
    expect(mockInvoices).toHaveLength(0);
  });

  test('offers no drafts to a Cashier', async () => {
    seedInvoice();
    await mount(`${list}&month=2026-11`, 'cashier');

    await screen.findByText('INV-TRO01-1');
    expect(
      screen.queryByRole('button', { name: 'Lập hóa đơn tháng' }),
    ).not.toBeInTheDocument();
  });
});
