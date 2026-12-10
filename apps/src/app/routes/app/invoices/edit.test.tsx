import { within } from '@testing-library/react';

import { P, mount, seedInvoice } from '@/app/__tests__/invoice-harness';
import { mockInvoices } from '@/testing/mocks/invoice-handlers';
import { screen } from '@/testing/test-utils';

const edit = (id: string) => `/app/invoices/${id}/edit?propertyId=${P}`;

const draft = () =>
  seedInvoice({
    code: null,
    status: 'draft',
    issueDate: null,
    dueDate: '2099-01-10',
    paid: 0,
    settlementStatus: null,
  });

describe('draft edit', () => {
  test('adds a discount with its reason and returns to the draft', async () => {
    const invoice = draft();
    const { user, router } = await mount(edit(invoice.id));

    await screen.findByRole('table', { name: 'Các khoản tự động' });
    await user.click(screen.getByRole('button', { name: 'Thêm khoản' }));
    const line = within(
      screen.getByRole('group', { name: 'Khoản nhập tay 1' }),
    );
    await user.click(line.getByRole('combobox', { name: 'Loại khoản' }));
    await user.click(await screen.findByRole('option', { name: 'Giảm trừ' }));
    await user.type(line.getByLabelText('Số tiền'), '200000');
    await user.type(line.getByLabelText('Nội dung'), 'Giảm do cúp nước');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    expect(
      await line.findByText('Thông tin này là bắt buộc.'),
    ).toBeInTheDocument();
    await user.type(line.getByLabelText('Lý do'), 'Cúp nước 3 ngày');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await screen.findByRole('heading', { name: 'Hóa đơn nháp' });
    expect(router.state.location.pathname).toBe(`/app/invoices/${invoice.id}`);
    expect(mockInvoices[0]?.total).toBe(2800000);
    expect(screen.getByText('Giảm do cúp nước')).toBeInTheDocument();
  });

  test('says an issued invoice cannot be edited', async () => {
    const invoice = seedInvoice();
    await mount(edit(invoice.id));

    expect(
      await screen.findByText('Chỉ sửa được hóa đơn nháp'),
    ).toBeInTheDocument();
  });
});
