import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
  seedPayment,
} from '@/app/__tests__/invoice-harness';
import { mockInvoices, mockPayments } from '@/testing/mocks/invoice-handlers';
import { expectDistinctActions, screen } from '@/testing/test-utils';

type User = Awaited<ReturnType<typeof mount>>['user'];

const invoicePage = (id: string) => `/app/invoices/${id}?propertyId=${P}`;
const paymentPage = (id: string) =>
  `/app/invoices/payments/${id}?propertyId=${P}`;

const choose = async (user: User, name: string) => {
  await user.click(screen.getByRole('button', { name: /Thêm thao tác|Khác/ }));
  await user.click(await screen.findByRole('menuitem', { name }));
};

/** A payment of Contract 1 that paid 1 000 000 of the seeded invoice. */
const paidPayment = () => {
  const invoice = seedInvoice();
  const payment = seedPayment({
    amount: 1000000,
    allocations: [
      { id: crypto.randomUUID(), invoiceId: invoice.id, amount: 1000000 },
    ],
  });

  return { invoice, payment };
};

describe('owner corrections', () => {
  test('lowers an issued invoice with a reason', async () => {
    const invoice = seedInvoice();
    const { user } = await mount(invoicePage(invoice.id));

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    await choose(user, 'Điều chỉnh hóa đơn');
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Số tiền'), '500000');
    await user.type(dialog.getByLabelText('Nội dung'), 'Giảm tiền nước');
    await user.type(dialog.getByLabelText('Lý do'), 'Đồng hồ hỏng');
    await user.click(dialog.getByRole('button', { name: 'Điều chỉnh' }));

    expect(await screen.findByText('Giảm tiền nước')).toBeInTheDocument();
    expect(mockInvoices[0]?.total).toBe(2500000);
  });

  test('cancels an issued invoice nothing was paid to', async () => {
    const invoice = seedInvoice({ paid: 0, settlementStatus: 'unpaid' });
    const { user } = await mount(invoicePage(invoice.id));

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    await choose(user, 'Hủy hóa đơn');
    expectDistinctActions(await screen.findByRole('dialog'));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Lập nhầm');
    await user.click(dialog.getByRole('button', { name: 'Hủy hóa đơn' }));

    expect(await screen.findByText('Lập nhầm')).toBeInTheDocument();
    expect(mockInvoices[0]?.status).toBe('cancelled');
  });

  test('offers a Manager no corrections', async () => {
    const invoice = seedInvoice({ paid: 0, settlementStatus: 'unpaid' });
    const { user } = await mount(invoicePage(invoice.id), 'manager');

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    await user.click(
      screen.getByRole('button', { name: /Thêm thao tác|Khác/ }),
    );
    expect(
      screen.queryByRole('menuitem', { name: 'Điều chỉnh hóa đơn' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Hủy hóa đơn' }),
    ).not.toBeInTheDocument();
  });

  test('reverses an allocation, so the invoice owes the money again', async () => {
    const { payment } = paidPayment();
    const { user } = await mount(paymentPage(payment.id));

    await user.click(
      await screen.findByRole('button', {
        name: 'Hoàn phân bổ vào INV-TRO01-1',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Phân bổ nhầm');
    await user.click(dialog.getByRole('button', { name: 'Hoàn phân bổ' }));

    expect(await screen.findByText('Phân bổ nhầm')).toBeInTheDocument();
    expect(mockInvoices[0]?.paid).toBe(0);
  });

  test('voids a payment and records its replacement', async () => {
    seedContract(1);
    const { payment } = paidPayment();
    const { user } = await mount(paymentPage(payment.id));

    await screen.findByRole('heading', { name: 'PAY-TRO01-1' });
    await choose(user, 'Hủy thanh toán');
    expectDistinctActions(await screen.findByRole('dialog'));
    const dialog = within(screen.getByRole('dialog'));
    // The void states what it does before it is confirmed.
    expect(
      dialog.getByRole('region', { name: 'Sau khi xác nhận' }),
    ).toHaveTextContent(/Đã hủy/);
    await user.type(dialog.getByLabelText('Lý do'), 'Sai số tiền');
    await user.click(
      dialog.getByRole('checkbox', { name: 'Ghi nhận thanh toán thay thế' }),
    );
    await user.clear(dialog.getByLabelText('Số tiền'));
    await user.type(dialog.getByLabelText('Số tiền'), '1500000');
    await user.click(dialog.getByRole('button', { name: 'Hủy thanh toán' }));

    expect(
      await screen.findByRole('heading', { name: 'PAY-TRO01-2' }),
    ).toBeInTheDocument();
    expect(mockPayments[0]?.voidReason).toBe('Sai số tiền');
    expect(mockPayments[1]?.amount).toBe(1500000);
    expect(mockInvoices[0]?.paid).toBe(0);
  });

  test('refunds money that was not allocated', async () => {
    const payment = seedPayment();
    const { user } = await mount(paymentPage(payment.id));

    await screen.findByRole('heading', { name: 'PAY-TRO01-1' });
    await choose(user, 'Hoàn tiền');
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Khách trả thừa');
    await user.click(dialog.getByRole('button', { name: 'Hoàn tiền' }));

    expect(
      await screen.findByRole('table', { name: 'Hoàn tiền' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Đã hoàn').length).toBeGreaterThan(0);
  });
});
