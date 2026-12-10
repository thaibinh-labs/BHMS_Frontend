import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
} from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { expectDistinctActions, screen } from '@/testing/test-utils';

const detail = (id: string) => `/app/invoices/${id}?propertyId=${P}`;

const draft = () =>
  seedInvoice({
    code: null,
    status: 'draft',
    issueDate: null,
    dueDate: '2099-01-10',
    paid: 0,
    settlementStatus: null,
  });

const choose = async (
  user: Awaited<ReturnType<typeof mount>>['user'],
  name: string,
) => {
  await user.click(screen.getByRole('button', { name: /Thêm thao tác|Khác/ }));
  await user.click(await screen.findByRole('menuitem', { name }));
};

describe('invoice detail', () => {
  test('issues a draft after confirming its total and due date', async () => {
    const invoice = draft();
    const { user } = await mount(detail(invoice.id));

    await screen.findByRole('heading', { name: 'Hóa đơn nháp' });
    expect(
      within(screen.getByRole('table', { name: 'Các khoản' })).getByText(
        'Tiền phòng',
        { selector: 'td' },
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /^Phát hành/ })[0]!);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('10/01/2099')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Phát hành hóa đơn' }));

    expect(
      await screen.findByRole('heading', { name: 'INV-TRO01-1' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Chưa thanh toán')).toBeInTheDocument();
    expect(mockInvoices.at(-1)?.status).toBe('issued');
  });

  test('cancels a draft with a reason', async () => {
    const invoice = draft();
    const { user } = await mount(detail(invoice.id));

    await screen.findByRole('heading', { name: 'Hóa đơn nháp' });
    await choose(user, 'Hủy nháp');
    expectDistinctActions(await screen.findByRole('dialog'));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
    await user.type(dialog.getByLabelText('Lý do'), 'Lập nhầm tháng');
    await user.click(dialog.getByRole('button', { name: 'Hủy nháp' }));

    expect(await screen.findByText('Lập nhầm tháng')).toBeInTheDocument();
    expect(mockInvoices[0]?.status).toBe('cancelled');
  });

  test('records a payment for what an issued invoice still owes', async () => {
    seedContract(1);
    const invoice = seedInvoice();
    const { user } = await mount(detail(invoice.id));

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    await user.click(
      screen.getAllByRole('button', { name: /^Ghi nhận thanh toán/ })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      await dialog.findByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
    ).toHaveValue('2.000.000');
    await user.click(
      dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }),
    );

    expect(
      await screen.findByRole('link', { name: 'PAY-TRO01-1' }),
    ).toBeInTheDocument();
    expect(mockInvoices[0]?.settlementStatus).toBe('paid');
  });

  test('offers no draft changes on an issued invoice', async () => {
    const invoice = seedInvoice();
    const { user } = await mount(detail(invoice.id));

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    expect(screen.getByText('Thanh toán một phần')).toBeInTheDocument();
    expect(screen.getByText('Quá hạn', { selector: '*' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Phát hành/ }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Thêm thao tác|Khác/ }),
    );
    expect(
      screen.queryByRole('menuitem', { name: 'Hủy nháp' }),
    ).not.toBeInTheDocument();
  });

  test('offers a Cashier no draft actions', async () => {
    const invoice = draft();
    await mount(detail(invoice.id), 'cashier');

    await screen.findByRole('heading', { name: 'Hóa đơn nháp' });
    expect(
      screen.queryByRole('button', { name: /Thêm thao tác|Khác/ }),
    ).not.toBeInTheDocument();
  });
});
