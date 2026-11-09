import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';

import { useRoomFilters } from '@/features/properties/rooms/hooks/use-room-filters';

const propertyId = '10000000-0000-4000-8000-000000000001';
const previewId = '50000000-0000-4000-8000-000000000001';

const Harness = () => {
  const filters = useRoomFilters({ kind: 'property', propertyId });
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <input
        aria-label="Room search"
        value={filters.draft.search}
        onChange={(event) => filters.changeText('search', event.target.value)}
        onCompositionStart={filters.compositionStart}
        onCompositionEnd={(event) =>
          filters.compositionEnd('search', event.currentTarget.value)
        }
      />
      <button onClick={() => navigate(`?${filters.previewParams(previewId)}`)}>
        Preview
      </button>
      <button
        onClick={() =>
          filters.selectLocation('30000000-0000-4000-8000-000000000001')
        }
      >
        Scope
      </button>
      <button onClick={() => filters.update('independentOnly', 'true')}>
        Independent
      </button>
      <button onClick={filters.resetAll}>Clear all</button>
      <button onClick={filters.clearLocation}>Clear location</button>
      <button onClick={() => navigate('?roomQ=history')}>History</button>
      <output data-testid="search">{location.search}</output>
    </>
  );
};

const mount = () =>
  render(
    <MemoryRouter initialEntries={['/?roomQ=applied&roomPage=2']}>
      <Harness />
    </MemoryRouter>,
  );

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const advance = () => act(() => vi.advanceTimersByTime(1000));

test.each(['Preview', 'Scope'])(
  'a late composition end cannot overwrite %s',
  (action) => {
    mount();
    const input = screen.getByLabelText('Room search');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: 'unfinished' } });
    advance();
    expect(screen.getByTestId('search')).toHaveTextContent(
      'roomQ=applied&roomPage=2',
    );
    fireEvent.click(screen.getByRole('button', { name: action }));
    const selected = screen.getByTestId('search').textContent ?? '';
    fireEvent.compositionEnd(input, { target: { value: 'old ending' } });
    advance();
    expect(screen.getByTestId('search')).toHaveTextContent(selected);
    expect(input).toHaveValue('applied');
  },
);

test('pending valid text commits atomically and does not later close preview', () => {
  mount();
  fireEvent.change(screen.getByLabelText('Room search'), {
    target: { value: 'new' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
  const selected = screen.getByTestId('search').textContent ?? '';
  expect(selected).toContain('roomQ=new');
  expect(selected).toContain(`roomPreviewId=${previewId}`);
  expect(selected).not.toContain('roomPage');
  advance();
  expect(screen.getByTestId('search')).toHaveTextContent(selected);
});

test('history navigation cancels an old composition without overwriting committed text', () => {
  mount();
  const input = screen.getByLabelText('Room search');
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: 'unfinished' } });
  fireEvent.click(screen.getByRole('button', { name: 'History' }));
  fireEvent.compositionEnd(input, { target: { value: 'old ending' } });
  advance();
  expect(input).toHaveValue('history');
  expect(screen.getByTestId('search')).toHaveTextContent('?roomQ=history');
});

test('a normal completed composition still applies after the existing debounce', () => {
  mount();
  const input = screen.getByLabelText('Room search');
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: 'Khu trọ' } });
  advance();
  expect(screen.getByTestId('search')).toHaveTextContent('roomQ=applied');
  fireEvent.compositionEnd(input);
  advance();
  expect(screen.getByTestId('search')).toHaveTextContent(
    new URLSearchParams({ roomQ: 'Khu trọ' }).toString(),
  );
  expect(screen.getByTestId('search')).not.toHaveTextContent(/roomPage/);
});

test('independent, hierarchy and clear-location changes commit atomically', () => {
  render(
    <MemoryRouter
      initialEntries={[
        '/?roomQ=applied&roomBuildingId=30000000-0000-4000-8000-000000000001&roomFloorId=40000000-0000-4000-8000-000000000001&roomPage=2',
      ]}
    >
      <Harness />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Independent' }));
  expect(screen.getByTestId('search')).toHaveTextContent(
    'roomIndependentOnly=true',
  );
  expect(screen.getByTestId('search')).not.toHaveTextContent(
    /roomBuildingId|roomFloorId|roomPage/,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Scope' }));
  expect(screen.getByTestId('search')).not.toHaveTextContent(
    /roomIndependentOnly/,
  );
  expect(screen.getByTestId('search')).toHaveTextContent('roomBuildingId=');
  fireEvent.click(screen.getByRole('button', { name: 'Independent' }));
  fireEvent.click(screen.getByRole('button', { name: 'Clear location' }));
  expect(screen.getByTestId('search')).toHaveTextContent('?roomQ=applied');
});

test('clear all cancels drafts and removes criteria and location while retaining unrelated URL state', () => {
  render(
    <MemoryRouter
      initialEntries={[
        '/?tab=rooms&structureBuildingQ=KEEP&roomQ=old&roomStatus=available&roomBuildingId=30000000-0000-4000-8000-000000000001&roomFloorId=40000000-0000-4000-8000-000000000001&roomPage=3&roomPageSize=50',
      ]}
    >
      <Harness />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Room search'), {
    target: { value: 'pending' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  advance();
  const params = new URLSearchParams(screen.getByTestId('search').textContent!);
  expect(params.get('tab')).toBe('rooms');
  expect(params.get('structureBuildingQ')).toBe('KEEP');
  expect(params.get('roomPageSize')).toBe('50');
  for (const key of [
    'roomQ',
    'roomStatus',
    'roomBuildingId',
    'roomFloorId',
    'roomPage',
  ])
    expect(params.has(key)).toBe(false);
  expect(screen.getByLabelText('Room search')).toHaveValue('');
});

test('text typed before a location change renders still commits', () => {
  mount();
  // One batch: the location effect runs after the typing, as under heavy load.
  // eslint-disable-next-line testing-library/no-unnecessary-act -- the batch is the point.
  act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Scope' }));
    fireEvent.change(screen.getByLabelText('Room search'), {
      target: { value: 'typed' },
    });
  });
  advance();
  expect(screen.getByTestId('search')).toHaveTextContent('roomQ=typed');
  expect(screen.getByTestId('search')).toHaveTextContent('roomBuildingId=');
});
