import { MemoryRouter, useLocation } from 'react-router';

import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { OperationalFilters } from './operational-filters';

const LocationDisplay = () => {
  const location = useLocation();

  return <output data-testid="location">{location.search}</output>;
};

test('owns only operational filter parameters and resets the page on change', async () => {
  const user = userEvent.setup();

  view(
    <MemoryRouter initialEntries={['/app/properties?source=shell&page=3']}>
      <OperationalFilters keyword />
      <LocationDisplay />
    </MemoryRouter>,
  );

  await user.type(screen.getByRole('textbox', { name: 'Từ khóa' }), 'P-101');

  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      '?source=shell&q=P-101',
    ),
  );
});

test('clears owned filter parameters without dropping unrelated query state', async () => {
  const user = userEvent.setup();

  view(
    <MemoryRouter
      initialEntries={[
        '/app/properties?source=shell&q=room&status=active&page=2',
      ]}
    >
      <OperationalFilters keyword statusOptions={[]} />
      <LocationDisplay />
    </MemoryRouter>,
  );

  await user.click(screen.getByRole('button', { name: /xóa bộ lọc/i }));

  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('?source=shell'),
  );
});
