import { within } from '@testing-library/react';

import {
  P,
  mount,
  payments,
  seedContract,
  seedInvoice,
  seedPayment,
} from '@/app/__tests__/invoice-harness';
import { businessToday } from '@/lib/business-date';
import { mockInvoices, mockPayments } from '@/testing/mocks/invoice-handlers';
import { screen, waitFor } from '@/testing/test-utils';

describe('payment list', () => {
  test('records a payment to a Contract and allocates part of it', async () => {
    seedContract(1);
    seedInvoice({ paid: 0, settlementStatus: 'unpaid' });
    const { user, router } = await mount(payments);

    // The list opens on the payments of this month.
    await screen.findByText('Không có thanh toán phù hợp');
    expect(router.state.location.search).toContain(
      `from=${businessToday().slice(0, 7)}-01`,
    );
    await user.click(
      screen.getAllByRole('button', { name: /^Ghi nhận thanh toán/ })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      dialog.getByRole('button', { name: /Hợp đồng \(không bắt buộc\)/ }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Chọn HD-TRO01-0001' }),
    );
    await user.type(dialog.getByLabelText('Số tiền'), '1000');
    await user.type(
      await dialog.findByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
      '2000000',
    );
    await user.click(
      dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }),
    );
    // The total line carries the error, and the amount it adds up is marked.
    expect(dialog.getByText(/vượt 1\.999\.000/)).toBeInTheDocument();
    expect(
      dialog.getByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
    ).toHaveAttribute('aria-invalid', 'true');

    // A row cannot take more than its invoice still owes.
    await user.clear(dialog.getByLabelText('Số tiền'));
    await user.type(dialog.getByLabelText('Số tiền'), '5000000');
    await user.clear(dialog.getByLabelText('Số tiền phân bổ cho INV-TRO01-1'));
    await user.type(
      dialog.getByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
      '4000000',
    );
    expect(dialog.getByText('Vượt số còn nợ của hóa đơn.')).toBeInTheDocument();
    await user.clear(dialog.getByLabelText('Số tiền phân bổ cho INV-TRO01-1'));
    await user.type(
      dialog.getByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
      '2000000',
    );

    await user.clear(dialog.getByLabelText('Số tiền'));
    await user.type(dialog.getByLabelText('Số tiền'), '3000000');
    expect(dialog.getByText(/còn lại 1\.000\.000/)).toBeInTheDocument();
    await user.click(
      dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'PAY-TRO01-1' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('table', { name: 'Phân bổ' })).getByText(
        'INV-TRO01-1',
      ),
    ).toBeInTheDocument();
    expect(mockInvoices[0]?.paid).toBe(2000000);
    expect(mockPayments[0]?.contractCode).toBe('HD-TRO01-0001');
  });

  test('filters by method in the URL and totals what matches', async () => {
    seedPayment({ amount: 1000000 });
    seedPayment({
      amount: 2000000,
      method: 'bank_transfer',
      reference: 'FT123',
    });
    await mount(`${payments}&method=bank_transfer`);

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách thanh toán' }),
    );
    expect(table.getByText('PAY-TRO01-2')).toBeInTheDocument();
    expect(table.queryByText('PAY-TRO01-1')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Tổng đã thu' })).getByText(
        /2\.000\.000/,
      ),
    ).toBeInTheDocument();
  });

  test('switches between invoices and payments', async () => {
    const { user, router } = await mount(payments);

    await user.click(await screen.findByRole('tab', { name: 'Hóa đơn' }));

    expect(router.state.location.pathname).toBe('/app/invoices');
    // The invoice list writes its default month into the URL after it opens.
    await waitFor(() =>
      expect(router.state.location.search).toBe(
        `?propertyId=${P}&month=${businessToday().slice(0, 7)}`,
      ),
    );
  });
});
