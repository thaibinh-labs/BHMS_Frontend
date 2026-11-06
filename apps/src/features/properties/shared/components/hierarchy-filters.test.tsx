import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';

import { HierarchyFilters } from '@/features/properties/shared/components/hierarchy-filters';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import { floorFilterKeys } from '@/lib/property-workspace-search';

const Harness = () => {
  const filters = useHierarchyFilters();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <HierarchyFilters filters={filters} label="khu trọ" />
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
      <output data-testid="url">{location.search}</output>
      <button onClick={() => navigate('?q=external&page=3')}>
        External URL
      </button>
      <button onClick={() => filters.update('status', 'active')}>Status</button>
    </>
  );
};

const mount = () =>
  render(
    <MemoryRouter initialEntries={['/app/properties?page=2']}>
      <Harness />
    </MemoryRouter>,
  );

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('search drafts apply after 350ms of idle time and reset pagination', () => {
  mount();
  const search = screen.getByLabelText('Tìm khu trọ');
  fireEvent.change(search, { target: { value: 'A' } });
  advance(300);
  fireEvent.change(search, { target: { value: 'An Bình' } });
  expect(search).toHaveValue('An Bình');
  advance(349);
  expect(screen.getByTestId('url')).toHaveTextContent('?page=2');
  advance(1);
  expect(screen.getByTestId('url')).toHaveTextContent(
    `?${new URLSearchParams({ q: 'An Bình' })}`,
  );
});

test('IME composition never applies unfinished text', () => {
  mount();
  const search = screen.getByLabelText('Tìm khu trọ');
  fireEvent.compositionStart(search);
  fireEvent.change(search, { target: { value: 'Khu tro' } });
  advance(1000);
  expect(screen.getByTestId('url')).toHaveTextContent('?page=2');
  fireEvent.change(search, { target: { value: 'Khu trọ' } });
  fireEvent.compositionEnd(search);
  advance(349);
  expect(screen.getByTestId('url')).toHaveTextContent('?page=2');
  advance(1);
  expect(screen.getByTestId('url')).toHaveTextContent(
    `?${new URLSearchParams({ q: 'Khu trọ' })}`,
  );
});

test('status is immediate and preserves the pending search draft', () => {
  mount();
  fireEvent.change(screen.getByLabelText('Tìm khu trọ'), {
    target: { value: 'Draft' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Status' }));
  expect(screen.getByTestId('url')).toHaveTextContent('?q=Draft&status=active');
  expect(screen.getByLabelText('Tìm khu trọ')).toHaveValue('Draft');
  advance(350);
  expect(screen.getByTestId('url')).toHaveTextContent('?q=Draft&status=active');
});

test('another hierarchy list cannot cancel an uncommitted search draft', () => {
  const Independent = () => {
    const buildings = useHierarchyFilters();
    const floors = useHierarchyFilters(floorFilterKeys, 'building');
    const location = useLocation();

    return (
      <>
        <HierarchyFilters label="tầng" filters={floors} />
        <button onClick={() => buildings.update('status', 'active')}>
          Building status
        </button>
        <output data-testid="url">{location.search}</output>
      </>
    );
  };

  render(
    <MemoryRouter>
      <Independent />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Tìm tầng'), {
    target: { value: 'Upper' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Building status' }));
  expect(screen.getByLabelText('Tìm tầng')).toHaveValue('Upper');
  advance(350);
  expect(screen.getByTestId('url')).toHaveTextContent(
    'status=active&structureFloorQ=Upper',
  );
});

test('reset clears pending and applied filters and cancels stale work', () => {
  mount();
  fireEvent.change(screen.getByLabelText('Tìm khu trọ'), {
    target: { value: 'Pending' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
  expect(screen.getByLabelText('Tìm khu trọ')).toHaveValue('');
  advance(1000);
  expect(screen.getByTestId('url')).toBeEmptyDOMElement();
});

test('external navigation synchronizes the input and cancels a stale timer', () => {
  mount();
  fireEvent.change(screen.getByLabelText('Tìm khu trọ'), {
    target: { value: 'Stale' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'External URL' }));
  expect(screen.getByLabelText('Tìm khu trọ')).toHaveValue('external');
  advance(1000);
  expect(screen.getByTestId('url')).toHaveTextContent('?q=external&page=3');
});

test('Back and Forward synchronize drafts and cancel pending edits', () => {
  render(
    <MemoryRouter
      initialEntries={[
        '/app/properties?q=previous',
        '/app/properties?q=current',
      ]}
      initialIndex={1}
    >
      <Harness />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Tìm khu trọ'), {
    target: { value: 'pending' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByLabelText('Tìm khu trọ')).toHaveValue('previous');
  advance(1000);
  expect(screen.getByTestId('url')).toHaveTextContent('?q=previous');
  fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
  expect(screen.getByLabelText('Tìm khu trọ')).toHaveValue('current');
});
