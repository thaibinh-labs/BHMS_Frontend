import { within } from '@testing-library/react';

import { P, mount, seedInvoice } from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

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
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Lập nhầm tháng');
    await user.click(dialog.getByRole('button', { name: 'Hủy nháp' }));

    expect(await screen.findByText('Lập nhầm tháng')).toBeInTheDocument();
    expect(mockInvoices[0]?.status).toBe('cancelled');
  });

  test('offers nothing to change on an issued invoice', async () => {
    const invoice = seedInvoice();
    await mount(detail(invoice.id));

    await screen.findByRole('heading', { name: 'INV-TRO01-1' });
    expect(screen.getByText('Thanh toán một phần')).toBeInTheDocument();
    expect(screen.getByText('Quá hạn', { selector: '*' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Thêm thao tác|Khác/ }),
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
