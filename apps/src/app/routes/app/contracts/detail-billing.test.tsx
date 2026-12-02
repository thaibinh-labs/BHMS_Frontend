import { waitFor, within } from '@testing-library/react';

import {
  chargeLine,
  seedCharges,
  seedElectricity,
  seedPeriod,
} from '@/app/__tests__/billing-harness';
import { P, mount, seed } from '@/app/__tests__/contract-harness';
import {
  mockAssignments,
  mockCharges,
  mockPeriods,
} from '@/testing/mocks/billing-handlers';
import { server } from '@/testing/mocks/server';
import { screen } from '@/testing/test-utils';

const contractId = '70000000-0000-4000-8000-000000000001';
const detail = (tab?: string) =>
  `/app/contracts/${contractId}?propertyId=${P}${tab ? `&tab=${tab}` : ''}`;

describe('billing on the Contract page', () => {
  test('shows what the Contract pays and stops a service from a month', async () => {
    seed({ status: 'active' });
    seedElectricity([{ startMonth: '2026-01', unitPrice: 3500 }]);
    const { user } = await mount(detail('dich-vu'));

    const table = within(
      await screen.findByRole('table', { name: 'Dịch vụ của hợp đồng' }),
    );
    expect(table.getByText('Giá chung')).toBeInTheDocument();
    expect(table.getByText(/3\.500/)).toBeInTheDocument();

    await user.click(
      table.getByRole('button', { name: 'Đổi giá áp dụng cho Điện' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('combobox', { name: 'Tính theo' }));
    await user.click(
      await screen.findByRole('option', { name: 'Không tính dịch vụ này' }),
    );
    await user.type(dialog.getByLabelText('Lý do'), 'Phòng dùng điện riêng');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    expect(await table.findByText('Không áp dụng')).toBeInTheDocument();
    expect(mockAssignments[0]).toMatchObject({
      contractId,
      choice: 'not_applicable',
      seriesId: null,
    });
    const history = within(
      screen.getByRole('table', { name: 'Lịch sử thay đổi' }),
    );
    expect(history.getByText('Phòng dùng điện riêng')).toBeInTheDocument();
    expect(history.getByText('Đang áp dụng')).toBeInTheDocument();
  });

  test('a change scheduled for a later month shows beside the service and in the history', async () => {
    seed({ status: 'active' });
    const electricity = seedElectricity();
    mockAssignments.push({
      id: crypto.randomUUID(),
      contractId,
      serviceId: electricity.id,
      startMonth: '2099-01',
      choice: 'not_applicable',
      seriesId: null,
      reason: 'Khách tự trả tiền điện',
      createdAt: new Date().toISOString(),
    });
    await mount(detail('dich-vu'));

    const table = within(
      await screen.findByRole('table', { name: 'Dịch vụ của hợp đồng' }),
    );
    // Still charged now; the stop comes later.
    expect(table.getByText('Giá chung')).toBeInTheDocument();
    expect(
      table.getByText('Từ 01/2099: Không tính dịch vụ này'),
    ).toBeInTheDocument();
    const history = within(
      screen.getByRole('table', { name: 'Lịch sử thay đổi' }),
    );
    expect(history.getByText('Sắp áp dụng')).toBeInTheDocument();
  });

  test('the change dialog opens on what the Contract has and sends nothing when it is kept', async () => {
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/services'))
        writes();
    });
    seed({ status: 'active' });
    seedElectricity([{ startMonth: '2026-01', unitPrice: 3500 }]);
    const { user } = await mount(detail('dich-vu'));

    await user.click(
      await screen.findByRole('button', { name: 'Đổi giá áp dụng cho Điện' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByRole('combobox', { name: 'Tính theo' }),
    ).toHaveTextContent('Theo bảng giá mặc định (Giá chung)');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(writes).not.toHaveBeenCalled();
    expect(mockAssignments).toHaveLength(0);
  });

  test('settles an ended Contract from its overview', async () => {
    const period = seedPeriod(-1);
    seed({
      status: 'ended',
      actualEndDate: period.startDate.replace(/-01$/, '-11'),
    });
    seedElectricity();
    seedCharges({
      actualEndDate: period.startDate.replace(/-01$/, '-11'),
      charges: [chargeLine({ quantity: 20, amount: 70000 })],
    });
    const { user } = await mount(detail());

    const card = within(
      await screen.findByRole('region', { name: 'Điện nước khi trả phòng' }),
    );
    // The total and its one line.
    expect(await card.findAllByText(/70\.000/)).toHaveLength(2);
    await user.click(card.getByRole('button', { name: 'Chốt phí trả phòng' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Chốt riêng' }));

    expect(await card.findByText('Đã chốt')).toBeInTheDocument();
    expect(mockCharges[period.id]![0]!.finalized).toBe(true);
    expect(mockPeriods[0]!.status).toBe('open');
  });

  test('a Cashier reads the services without changing them', async () => {
    seed({ status: 'active' });
    seedElectricity();
    await mount(detail('dich-vu'), 'cashier');

    const table = within(
      await screen.findByRole('table', { name: 'Dịch vụ của hợp đồng' }),
    );
    expect(
      table.queryByRole('button', { name: /^Đổi giá áp dụng/ }),
    ).not.toBeInTheDocument();
  });
});
