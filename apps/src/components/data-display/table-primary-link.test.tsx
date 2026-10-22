import { render as renderBare, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { screen, userEvent } from '@/testing/test-utils';

import { TablePrimaryLink } from './table-primary-link';

test('renders a full-width primary detail link with keyboard focus styling', async () => {
  renderBare(
    <MemoryRouter>
      <TablePrimaryLink href="/app/users/user-1?scope=all">
        Nguyễn An
      </TablePrimaryLink>
    </MemoryRouter>,
  );

  const link = screen.getByRole('link', { name: 'Nguyễn An' });
  expect(link.tagName).toBe('A');
  expect(link).toHaveAttribute('href', '/app/users/user-1?scope=all');
  expect(link).toHaveClass(
    'w-full',
    'break-words',
    'hover:underline',
    'focus-visible:ring-2',
  );

  await userEvent.tab();
  expect(link).toHaveFocus();
});

test('allows identity cells to limit hover underlines to selected content', () => {
  renderBare(
    <MemoryRouter>
      <TablePrimaryLink href="/app/users/user-1" underlineOnHover={false}>
        <span className="group-hover:underline group-focus-visible:underline">
          Nguyễn An
        </span>
        <span aria-hidden="true">NA</span>
        <span>Owner toàn hệ thống</span>
      </TablePrimaryLink>
    </MemoryRouter>,
  );

  const link = screen.getByRole('link', { name: /Nguyễn An/ });
  const linkContent = within(link);
  const name = linkContent.getByText('Nguyễn An');
  const avatar = linkContent.getByText('NA');
  const description = linkContent.getByText('Owner toàn hệ thống');
  expect(link).toHaveClass('group', 'focus-visible:ring-2');
  expect(link).not.toHaveClass('hover:underline');
  expect(name).toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
  expect(description).not.toHaveClass('group-hover:underline');
  expect(avatar).not.toHaveClass('group-hover:underline');
});
