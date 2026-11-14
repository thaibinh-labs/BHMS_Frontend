import { view, screen } from '@/testing/test-utils';

import { QueryList } from './query-list';

type Data = { items: string[] } | undefined;

const query = (
  patch: Partial<{
    isPending: boolean;
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    data: Data;
  }>,
) => ({
  isPending: false,
  isFetching: false,
  isError: false,
  error: null,
  refetch: vi.fn(),
  data: { items: ['one'] } as Data,
  ...patch,
});

const list = (q: ReturnType<typeof query>, invalid?: string) => (
  <QueryList
    query={q}
    items={(data) => data.items}
    invalid={invalid && <p>{invalid}</p>}
    empty={<p>empty</p>}
  >
    {(items) => <p>rows: {items.join()}</p>}
  </QueryList>
);

test('renders rows, the empty state, or neither while loading', () => {
  const { rerender } = view(list(query({})));
  expect(screen.getByText('rows: one')).toBeInTheDocument();

  rerender(list(query({ data: { items: [] } })));
  expect(screen.getByText('empty')).toBeInTheDocument();

  rerender(list(query({ isPending: true, isFetching: true, data: undefined })));
  expect(screen.queryByText(/rows|empty/)).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
});

test('hides stale rows on error and announces background refresh', () => {
  const { rerender } = view(
    list(query({ isError: true, error: new Error('x') })),
  );
  expect(screen.queryByText('rows: one')).not.toBeInTheDocument();

  rerender(list(query({ isFetching: true })));
  expect(screen.getByText('rows: one')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/./);
});

test('invalid input replaces loading and results', () => {
  view(list(query({ isPending: true }), 'bad page'));
  expect(screen.getByText('bad page')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.queryByText('rows: one')).not.toBeInTheDocument();
});
