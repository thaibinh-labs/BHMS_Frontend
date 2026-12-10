import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';

import { useUrlFilters } from './use-url-filters';

const names = ['code', 'month'] as const;

const Harness = ({
  defaults,
}: {
  defaults?: Partial<Record<(typeof names)[number], string>>;
}) => {
  const filters = useUrlFilters(names, defaults);
  const location = useLocation();

  return (
    <>
      <button onClick={() => filters.change('code', 'A-1')}>Type</button>
      <button onClick={() => filters.apply(filters.draft)}>Apply</button>
      <button onClick={filters.clear}>Clear</button>
      <button onClick={() => filters.setPage(3)}>Page 3</button>
      <output data-testid="search">{location.search}</output>
      <output data-testid="applied">{JSON.stringify(filters.applied)}</output>
      <output data-testid="active">{String(filters.active)}</output>
    </>
  );
};

const open = (
  entry: string,
  defaults?: Parameters<typeof Harness>[0]['defaults'],
) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Harness defaults={defaults} />
    </MemoryRouter>,
  );

test('opens with the defaults and writes them to the URL at once', () => {
  open('/', { month: '2026-12' });

  expect(screen.getByTestId('applied')).toHaveTextContent('"month":"2026-12"');
  expect(screen.getByTestId('search')).toHaveTextContent('?month=2026-12');
});

test('keeps the filters of the URL instead of the defaults', () => {
  open('/?code=B-2', { month: '2026-12' });

  expect(screen.getByTestId('search')).toHaveTextContent('?code=B-2');
  expect(screen.getByTestId('applied')).toHaveTextContent('"month":""');
});

test('apply writes the draft and goes back to the first page', () => {
  open('/?page=4');

  fireEvent.click(screen.getByText('Type'));
  fireEvent.click(screen.getByText('Apply'));

  expect(screen.getByTestId('search')).toHaveTextContent('?code=A-1');
  expect(screen.getByTestId('active')).toHaveTextContent('true');
});

test('clear removes every filter and the page, even a default', () => {
  open('/', { month: '2026-12' });

  fireEvent.click(screen.getByText('Page 3'));
  fireEvent.click(screen.getByText('Clear'));

  expect(screen.getByTestId('search')).toHaveTextContent(/^$/);
  expect(screen.getByTestId('active')).toHaveTextContent('false');
});
