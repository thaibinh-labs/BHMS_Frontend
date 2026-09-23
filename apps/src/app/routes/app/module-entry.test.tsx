import { MemoryRouter } from 'react-router';

import { render, screen } from '@/testing/test-utils';

import { appRouteCatalog } from '@/app/route-catalog';

import { AppRouteGuard } from './module-entry';

test('renders unavailable and forbidden routes as intentional states', () => {
  const route = appRouteCatalog[0];
  const { rerender } = render(
    <MemoryRouter>
      <AppRouteGuard route={route} />
    </MemoryRouter>,
  );

  expect(screen.getByText('Chưa sẵn sàng')).toBeInTheDocument();

  rerender(
    <MemoryRouter>
      <AppRouteGuard isAllowed={false} route={route} />
    </MemoryRouter>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Không có quyền truy cập',
  );
});
