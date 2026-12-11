import { within } from '@testing-library/react';

import { mount } from '@/app/__tests__/report-harness';
import { apiRoutes } from '@/lib/api-routes';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

const field = () => screen.findByRole('searchbox', { name: 'Tìm kiếm' });

describe('global search', () => {
  test('the / key focuses the field from the page', async () => {
    const { user } = await mount();
    const input = await field();

    await user.click(screen.getByRole('main'));
    await user.keyboard('/');

    expect(input).toHaveFocus();
  });

  test('groups results by kind and links to the detail page in its Property', async () => {
    const { user } = await mount();

    await user.type(await field(), 'A101');

    const rooms = await screen.findByRole('region', { name: 'Phòng' });
    const link = within(rooms).getByRole('link', { name: /A101/ });
    expect(link).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/app\/properties\/.+\/rooms\/.+/),
    );
    expect(
      screen.getByRole('region', { name: 'Kết quả tìm kiếm' }),
    ).toBeVisible();
  });

  test('arrow keys move through the results and Enter opens the first one', async () => {
    const { router, user } = await mount();
    const input = await field();

    await user.type(input, 'A101');
    const rooms = await screen.findByRole('region', { name: 'Phòng' });
    const [first] = within(rooms).getAllByRole('link');

    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(input).toHaveFocus();

    await user.keyboard('{Enter}');
    // The page behind the link loads lazily, which is slow while the whole suite runs.
    await waitFor(
      () =>
        expect(router.state.location.pathname).toMatch(
          /^\/app\/properties\/.+\/rooms\/.+/,
        ),
      { timeout: 10_000 },
    );
  });

  test('sends the term in the body only, never in a URL', async () => {
    const urls: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes(apiRoutes.search)) urls.push(request.url);
    });
    const { router, user } = await mount();

    await user.type(await field(), 'Khách thuê 1');
    await screen.findByRole('region', { name: 'Người thuê' });

    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((url) => !/khách|thuê|term/i.test(decodeURI(url)))).toBe(
      true,
    );
    expect(router.state.location.search).not.toMatch(/Kh|term/);
  });

  test('asks for more characters before searching', async () => {
    const { user } = await mount();

    await user.type(await field(), 'A');

    expect(
      await screen.findByText('Nhập ít nhất 2 ký tự.'),
    ).toBeInTheDocument();
  });

  test('says when nothing matches', async () => {
    const { user } = await mount();

    await user.type(await field(), 'khong-co-gi-ca');

    expect(
      await screen.findByText('Không tìm thấy kết quả'),
    ).toBeInTheDocument();
  });

  test('a Cashier finds no rooms and is told which kinds are left out', async () => {
    const { user } = await mount('/app', 'cashier');

    await user.type(await field(), 'INV');

    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Hóa đơn' })).toBeVisible(),
    );
    expect(
      screen.queryByRole('region', { name: 'Phòng' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Bạn không có quyền tìm/)).toBeInTheDocument();
  });
});
