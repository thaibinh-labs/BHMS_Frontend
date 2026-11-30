import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { fixtureIds } from '@/testing/mocks/access-fixtures';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { screen } from '@/testing/test-utils';

describe('contract detail', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;

  const planned = {
    occupants: [
      {
        tenantId: '60000000-0000-4000-8000-000000000001',
        plannedStartDate: '2026-12-01',
      },
    ],
  };

  test('a draft that is complete is submitted and taken back', async () => {
    seed(planned);
    const { user } = await mount(detail);

    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(screen.getByText(/Hợp đồng chưa giữ phòng/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Chốt và gửi ký' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(/bị khóa để in và ký/)).toBeInTheDocument();
    expect(mockContracts[0].status).toBe('draft');
    await user.click(dialog.getByRole('button', { name: 'Chốt và gửi ký' }));
    expect(await screen.findByText('Chờ ký')).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Mở lại để sửa' }),
    );
    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(mockContracts[0].version).toBe(3);
  });

  test('open tasks of the draft block the submit and say why', async () => {
    seed({ billingDay: null, chargeStartBasis: null });
    await mount(detail);

    expect(await screen.findByText('Ngày thu tiền')).toBeInTheDocument();
    expect(screen.getByText('Cách tính tiền')).toBeInTheDocument();
    expect(screen.getByText('Có ít nhất 1 người ở')).toBeInTheDocument();
    expect(screen.getByText('Còn 3 việc ở bản nháp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Chốt và gửi ký' }),
    ).toBeDisabled();
    // The deposit belongs to the next stage, so the draft is not told to do it yet.
    expect(screen.getByText('Đã thu tiền cọc')).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: /Tiền cọc.*việc còn lại/ }),
    ).not.toBeInTheDocument();
  });

  test('a Contract of another Property is not found', async () => {
    seed({ propertyId: fixtureIds.propertyB });
    await mount(detail);

    expect(await screen.findByText(/không tìm thấy/i)).toBeInTheDocument();
  });
});
