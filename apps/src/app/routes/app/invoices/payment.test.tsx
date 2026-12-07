import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
  seedPayment,
} from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

const detail = (id: string) => `/app/invoices/payments/${id}?propertyId=${P}`;

describe('payment detail', () => {
  test('allocates what a payment still holds to its Contract invoices', async () => {
    seedContract(1);
    seedInvoice({ paid: 0, settlementStatus: 'unpaid' });
    const payment = seedPayment();
    const { user } = await mount(detail(payment.id));

    await screen.findByRole('heading', { name: 'PAY-TRO01-1' });
    expect(
      screen.getByText('Chưa phân bổ vào hóa đơn nào.'),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /^Phân bổ/ })[0]!);
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(
      await dialog.findByLabelText('Số tiền phân bổ cho INV-TRO01-1'),
      '3000000',
    );
    await user.click(dialog.getByRole('button', { name: 'Phân bổ' }));

    expect(
      await screen.findByRole('table', { name: 'Phân bổ' }),
    ).toBeInTheDocument();
    expect(mockInvoices[0]?.settlementStatus).toBe('paid');
    expect(
      screen.queryByRole('button', { name: /^Phân bổ/ }),
    ).not.toBeInTheDocument();
  });
});
