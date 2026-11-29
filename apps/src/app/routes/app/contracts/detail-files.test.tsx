import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent } from '@/testing/test-utils';

describe('files', () => {
  const tab = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}&tab=tep`;
  const pdfBytes = () => new TextEncoder().encode('%PDF-1.4 test').buffer;
  const stored = (n: number) => ({
    id: `90000000-0000-4000-8000-00000000000${n}`,
    contentType: 'application/pdf',
    size: 2400000,
    uploadedAt: '2026-11-21T03:00:00Z',
    bytes: pdfBytes(),
  });

  test('adds a PDF as the raw body and lists it', async () => {
    seed();
    const sent: { type: string | null; length: number }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/attachments'))
        sent.push({
          type: request.headers.get('Content-Type'),
          length: (await request.clone().arrayBuffer()).byteLength,
        });
    });
    const { user } = await mount(tab);

    expect(await screen.findByText('0 / 5 tệp')).toBeInTheDocument();
    await user.upload(
      screen.getByTestId('contract-file-input'),
      new File([pdfBytes()], 'hop-dong.pdf', { type: 'application/pdf' }),
    );

    expect(await screen.findByText('1 / 5 tệp')).toBeInTheDocument();
    expect(screen.getByText(/Tệp 1 \(PDF, /)).toBeInTheDocument();
    expect(sent).toEqual([
      { type: 'application/octet-stream', length: pdfBytes().byteLength },
    ]);
  });

  test('a file of the wrong type is stopped before any request', async () => {
    seed();
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/attachments')) sent.push(request.url);
    });
    await mount(tab);
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(
      await screen.findByTestId('contract-file-input'),
      new File(['text'], 'ghi-chu.txt', { type: 'text/plain' }),
    );

    expect(await screen.findByText(/Chỉ nhận ảnh/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  test('the sixth file is refused and the add control is disabled', async () => {
    seed({ attachments: [1, 2, 3, 4, 5].map(stored) });
    await mount(tab);

    expect(await screen.findByText('5 / 5 tệp')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/Đã đủ 5 tệp/).length).toBeGreaterThan(0);
  });

  test('removing a file asks first and then frees the slot', async () => {
    seed({ attachments: [stored(1)] });
    const { user } = await mount(tab);

    await user.click(await screen.findByRole('button', { name: 'Gỡ tệp 1' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(mockContracts[0].attachments).toHaveLength(1);
    await user.click(dialog.getByRole('button', { name: 'Gỡ' }));

    expect(await screen.findByText('0 / 5 tệp')).toBeInTheDocument();
    expect(mockContracts[0].attachments).toHaveLength(0);
  });

  test('an ended Contract keeps the files readable and read only', async () => {
    seed({ status: 'ended', attachments: [stored(1)] });
    await mount(tab);

    expect(await screen.findByText('1 / 5 tệp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tải về tệp 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm tệp' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Gỡ tệp 1' }),
    ).not.toBeInTheDocument();
  });
});
