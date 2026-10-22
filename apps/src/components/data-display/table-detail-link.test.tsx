import { MemoryRouter } from 'react-router';

import { render, screen, userEvent } from '@/testing/test-utils';

import { TableDetailLink } from './table-detail-link';

test('renders a compact detail link with an accessible label and keyboard tooltip', async () => {
  render(
    <MemoryRouter>
      <TableDetailLink to="/app/users/user-1" label="Xem tài khoản Nguyễn An" />
    </MemoryRouter>,
  );

  const link = screen.getByRole('link', {
    name: 'Xem tài khoản Nguyễn An',
  });
  expect(link).toHaveAttribute('href', '/app/users/user-1');
  expect(link).toHaveClass('size-touch');
  expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(link.querySelector('span')).toHaveClass(
    'group-hover:after:opacity-100',
    'group-focus-visible:after:opacity-100',
    'motion-reduce:after:transition-none',
  );

  await userEvent.tab();
  expect(link).toHaveFocus();
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Xem chi tiết');
});
