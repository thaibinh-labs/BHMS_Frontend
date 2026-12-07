import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
} from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

const debt = `/app/invoices/debt?propertyId=${P}`;

describe('debt', () => {
  test('lists what is owed, oldest due date first, with its totals', async () => {
    seedInvoice({ code: 'INV-TRO01-2', dueDate: '2099-01-10' });
    seedInvoice({ code: 'INV-TRO01-1' });
    seedInvoice({
      code: 'INV-TRO01-3',
      paid: 3000000,
      settlementStatus: 'paid',
    });
    await mount(debt, 'cashier');

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách công nợ' }),
    );
    const codes = table
      .getAllByRole('link', { name: /^INV-/ })
      .map((link) => link.textContent);
    expect(codes).toEqual(['INV-TRO01-1', 'INV-TRO01-2']);
    expect(
      within(screen.getByRole('group', { name: 'Hóa đơn còn nợ' })).getByText(
        '2',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Quá hạn' })).getByText(
        /2\.000\.000/,
      ),
    ).toBeInTheDocument();
  });

  test('keeps the recipient name out of the URL', async () => {
    seedInvoice();
    seedInvoice({ code: 'INV-TRO01-2', recipientName: 'Trần Thị Bình' });
    const { user, router } = await mount(debt);

    await screen.findByRole('table', { name: 'Danh sách công nợ' });
    await user.type(screen.getByLabelText('Người nhận'), 'Bình');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));

    expect(
      await screen.findByRole('group', { name: 'Hóa đơn còn nợ' }),
    ).toHaveTextContent('1');
    expect(screen.queryByText('INV-TRO01-1')).not.toBeInTheDocument();
    expect(decodeURIComponent(router.state.location.search)).not.toContain(
      'Bình',
    );
  });

  test('records a payment from a row for what it owes', async () => {
    seedContract(1);
    seedInvoice();
    const { user } = await mount(debt);

    await user.click(
      await screen.findByRole('button', {
        name: 'Ghi nhận thanh toán cho INV-TRO01-1',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await dialog.findByLabelText('Số tiền phân bổ cho INV-TRO01-1');
    await user.click(
      dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }),
    );

    expect(
      await screen.findByText('Không có hóa đơn nào còn nợ'),
    ).toBeInTheDocument();
    expect(mockInvoices[0]?.settlementStatus).toBe('paid');
  });
});
