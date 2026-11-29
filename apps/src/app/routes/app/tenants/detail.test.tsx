import { fireEvent, within } from '@testing-library/react';

import { P, mount, table, unmount } from '@/app/__tests__/tenant-harness';
import { ageOn } from '@/features/tenants/components/tenant-detail';
import { fixtureIds, mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { screen } from '@/testing/test-utils';

describe('detail', () => {
  const an = '60000000-0000-4000-8000-000000000001';

  test('opens from the list and shows the whole profile with tenant.sensitive.read', async () => {
    const { user, router } = await mount();

    await user.click(
      within(await table()).getByRole('link', { name: 'Nguyễn Văn An' }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${an}`);
    expect(router.state.location.search).toBe(`?propertyId=${P}`);
    expect(screen.getByText('Nam')).toBeInTheDocument();
    expect(screen.getByText('CCCD')).toBeInTheDocument();
    expect(
      screen.getByText(`01/04/1999 · ${ageOn('1999-04-01')} tuổi`),
    ).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Thị Bình · Mẹ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '0901 234 567' })).toHaveAttribute(
      'href',
      'tel:0901 234 567',
    );
    // The document number is masked until the user asks to see it.
    expect(screen.queryByText('079099000123')).not.toBeInTheDocument();
    expect(screen.getByText('•••• 0123')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện số giấy tờ' }));
    expect(screen.getByText('079099000123')).toBeInTheDocument();
    // Visible but not provided is said so; it is not hidden.
    expect(screen.getByText('Địa chỉ thường trú')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa cung cấp').length).toBeGreaterThan(0);
    // The Contracts and the stays are tabs of their own, apart from the profile.
    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Liên hệ',
      'Liên hệ khẩn cấp',
      'Thông tin cá nhân',
      'Giấy tờ tùy thân',
      'Tệp giấy tờ',
      'Ghi chú',
    ]);
  });

  test('leaves out sensitive fields the user cannot read', async () => {
    await mount(`/app/tenants/${an}?propertyId=${P}`, 'manager');

    expect(await screen.findByText('0901 234 567')).toBeInTheDocument();
    expect(screen.queryByText('079099000123')).not.toBeInTheDocument();
    expect(screen.queryByText('Ngày sinh')).not.toBeInTheDocument();
    expect(screen.queryByText('Giấy tờ tùy thân')).not.toBeInTheDocument();
    expect(screen.getByText('Thông tin cá nhân')).toBeInTheDocument();
  });

  test('a Tenant of another Property and an invalid id both show not found', async () => {
    await mount(
      `/app/tenants/60000000-0000-4000-8000-000000000003?propertyId=${P}`,
    );
    expect(
      await screen.findByText('Không tìm thấy dữ liệu'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lê Hoàng Phúc')).not.toBeInTheDocument();

    unmount?.();
    await mount(`/app/tenants/not-a-uuid?propertyId=${P}`);
    expect(
      await screen.findByText(
        'Người thuê không hợp lệ hoặc không thuộc khu trọ này.',
      ),
    ).toBeInTheDocument();
  });
});

describe('attachments', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const detail = `/app/tenants/${an}?propertyId=${P}`;
  const png = (name = 'front.png') =>
    new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2])],
      name,
      { type: 'image/png' },
    );
  const choose = (side: 'front' | 'back', file: File) =>
    fireEvent.change(screen.getByTestId(`attachment-input-${side}`), {
      target: { files: [file] },
    });
  const puts: string[] = [];

  const recordPuts = () => {
    puts.length = 0;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT' && request.url.includes('/attachments/'))
        puts.push(request.url);
    });
  };

  const slot = (name: string) => within(screen.getByRole('group', { name }));

  test('the Owner adds a file to a side and sees it', async () => {
    recordPuts();
    await mount(detail);

    expect(
      await screen.findByRole('heading', { name: 'Mặt trước' }),
    ).toBeInTheDocument();
    expect(slot('Mặt trước').getByText('Chưa có tệp')).toBeInTheDocument();
    choose('front', png());

    expect(
      await screen.findByAltText('Xem trước Mặt trước'),
    ).toBeInTheDocument();
    expect(slot('Mặt trước').getByText(/Ảnh · 1 KB/)).toBeInTheDocument();
    expect(slot('Mặt sau').getByText('Chưa có tệp')).toBeInTheDocument();
    expect(puts).toHaveLength(1);
    expect(puts[0]).toContain('/attachments/front?version=1');
  });

  test('a file the server would refuse is stopped before any request', async () => {
    recordPuts();
    await mount(detail);
    await screen.findByRole('heading', { name: 'Mặt trước' });

    choose('front', new File(['<html>'], 'page.html', { type: 'text/html' }));

    expect(
      await screen.findByText(/Dùng ảnh JPEG, PNG, WebP, GIF, BMP, TIFF/),
    ).toBeInTheDocument();
    choose('back', new File([], 'empty.png', { type: 'image/png' }));
    expect(await screen.findByText('Tệp trống.')).toBeInTheDocument();
    expect(puts).toHaveLength(0);
  });

  test('removing a file asks first and then empties the side', async () => {
    const { user } = await mount(detail);
    await screen.findByRole('heading', { name: 'Mặt trước' });
    choose('front', png());
    await screen.findByAltText('Xem trước Mặt trước');

    await user.click(
      slot('Mặt trước').getByRole('button', { name: 'Xóa tệp' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Xóa tệp này?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Xóa tệp' }));

    expect(
      await slot('Mặt trước').findByText('Chưa có tệp'),
    ).toBeInTheDocument();
    expect(
      screen.queryByAltText('Xem trước Mặt trước'),
    ).not.toBeInTheDocument();
  });

  test('staff without sensitive read see no file panel', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');
    await mount(detail, 'manager');

    await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' });
    expect(
      screen.queryByRole('heading', { name: 'Mặt trước' }),
    ).not.toBeInTheDocument();
  });

  test('a shared profile shows its files to staff but offers no change', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage', 'tenant.sensitive.read');
    mockTenants
      .find((tenant) => tenant.id === an)!
      .propertyIds.push(fixtureIds.propertyB);
    await mount(detail, 'manager');

    expect(
      await screen.findByRole('heading', { name: 'Mặt trước' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
  });
});
