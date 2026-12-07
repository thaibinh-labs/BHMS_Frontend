import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedContract,
  seedInvoice,
} from '@/app/__tests__/invoice-harness';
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
