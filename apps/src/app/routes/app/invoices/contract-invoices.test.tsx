import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
} from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

describe('contract invoices tab', () => {
  test('shows the Contract invoices and what it still owes', async () => {
    const contract = seedContract(1);
    seedInvoice();
    seedInvoice({
      code: 'INV-TRO01-9',
      contractId: '70000000-0000-4000-8000-000000000002',
    });
    await mount(`/app/contracts/${contract.id}?propertyId=${P}&tab=hoa-don`);

    const table = within(
      await screen.findByRole('table', { name: 'Hóa đơn của hợp đồng' }),
    );
    expect(table.getByText('INV-TRO01-1')).toBeInTheDocument();
    expect(table.queryByText('INV-TRO01-9')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Còn nợ' })).getByText(
        /2\.000\.000/,
      ),
    ).toBeInTheDocument();
  });
});

describe('settlement', () => {
  test('makes the settlement draft of an ended Contract', async () => {
    const contract = seedContract(1, {
      status: 'ended',
      actualEndDate: '2026-11-30',
    });
    seedInvoice({
      code: null,
      status: 'draft',
      issueDate: null,
      paid: 0,
      settlementStatus: null,
    });
    const { user } = await mount(
      `/app/contracts/${contract.id}?propertyId=${P}&tab=hoa-don`,
    );

    await user.click(
      await screen.findByRole('button', { name: 'Lập hóa đơn quyết toán' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      dialog.getByRole('button', { name: 'Lập hóa đơn quyết toán' }),
    );

    expect(
      await dialog.findByText('Đã lập hóa đơn quyết toán nháp.'),
    ).toBeInTheDocument();
    expect(dialog.getByText('1')).toBeInTheDocument();
    expect(
      dialog.getByRole('link', { name: 'Mở hóa đơn quyết toán nháp' }),
    ).toBeInTheDocument();
    expect(mockInvoices[0]?.status).toBe('cancelled');
    expect(mockInvoices[1]?.isSettlement).toBe(true);
  });

  test('offers no settlement on an active Contract', async () => {
    const contract = seedContract(1);
    await mount(`/app/contracts/${contract.id}?propertyId=${P}&tab=hoa-don`);

    await screen.findByText('Hợp đồng chưa có hóa đơn');
    expect(
      screen.queryByRole('button', { name: 'Lập hóa đơn quyết toán' }),
    ).not.toBeInTheDocument();
  });
});
