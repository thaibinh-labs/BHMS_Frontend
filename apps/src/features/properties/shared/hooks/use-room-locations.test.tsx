import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import {
  buildingsApi,
  getBuildings,
} from '@/features/properties/api/building-queries';
import { floorsApi, getFloors } from '@/features/properties/api/floor-queries';
import type { Building } from '@/features/properties/api/hierarchy-contracts';
import { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';

vi.mock('@/lib/session/session-provider', () => ({
  useSession: () => ({ actor: { id: 'a', accessVersion: 'v1' } }),
}));

vi.mock('@/lib/property-context', () => ({
  usePropertyContext: () => ({ can: () => true }),
}));

vi.mock('@/features/properties/api/building-queries', () => ({
  getBuildings: vi.fn(),
  buildingsApi: { detail: vi.fn() },
}));

vi.mock('@/features/properties/api/floor-queries', () => ({
  getFloors: vi.fn(),
  floorsApi: { detail: vi.fn() },
}));

const propertyId = '10000000-0000-4000-8000-000000000001';

const selected: Building = {
  id: '30000000-0000-4000-8000-000000000001',
  propertyId,
  code: 'B',
  name: 'Selected building',
  status: 'active',
  version: 1,
};

const page = (items: Building[], totalCount = 100) => ({
  items,
  totalCount,
  page: 1,
  pageSize: 50,
});

const mount = (buildingId = '', floorId?: string) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  const view = renderHook(
    () =>
      useRoomLocations(propertyId, buildingId, {
        floors: Boolean(floorId),
        floorId,
      }),
    { wrapper },
  );
  act(() => view.result.current.buildings.remote.onOpenChange(true));
  if (floorId) act(() => view.result.current.floors.remote.onOpenChange(true));

  return { ...view, client };
};

beforeEach(() => {
  vi.mocked(getBuildings)
    .mockReset()
    .mockResolvedValue(page([selected]));
  vi.mocked(buildingsApi.detail).mockReset().mockResolvedValue(selected);
  vi.mocked(floorsApi.detail).mockReset();
  vi.mocked(getFloors).mockReset();
});

test('an empty successful page stops Load More and preserves loaded options', async () => {
  vi.mocked(getBuildings)
    .mockResolvedValueOnce(page([selected]))
    .mockResolvedValueOnce(page([]));
  const hook = mount();
  await waitFor(() =>
    expect(hook.result.current.buildings.data).toHaveLength(1),
  );
  await act(async () => {
    await hook.result.current.buildings.fetchNextPage();
  });
  expect(hook.result.current.buildings.data).toEqual([selected]);
  await waitFor(() =>
    expect(hook.result.current.buildings.remote.hasMore).toBe(false),
  );
  expect(getBuildings).toHaveBeenLastCalledWith(
    propertyId,
    expect.objectContaining({ page: 2, pageSize: 50 }),
    expect.any(AbortSignal),
  );
  hook.client.clear();
});

test('transient failure retries the same page, deduplicates and search starts at page one with selection pinned', async () => {
  const extra = {
    ...selected,
    id: '30000000-0000-4000-8000-000000000002',
    code: 'B2',
  };
  vi.mocked(getBuildings)
    .mockResolvedValueOnce(page([selected]))
    .mockRejectedValueOnce({ status: 503 })
    .mockResolvedValueOnce(page([selected, extra], 3))
    .mockResolvedValueOnce(page([extra], 1));
  const hook = mount(selected.id);
  await waitFor(() =>
    expect(hook.result.current.buildings.remote.hasMore).toBe(true),
  );
  await act(async () => {
    await hook.result.current.buildings.fetchNextPage();
  });
  expect(hook.result.current.buildings.data).toEqual([selected]);
  await waitFor(() =>
    expect(hook.result.current.buildings.remote.loadMoreError).toBeTruthy(),
  );
  await act(async () => {
    await hook.result.current.buildings.fetchNextPage();
  });
  await waitFor(() =>
    expect(hook.result.current.buildings.data).toEqual([selected, extra]),
  );
  expect(
    vi.mocked(getBuildings).mock.calls.map(([, input]) => input.page),
  ).toEqual([1, 2, 2]);
  act(() => hook.result.current.buildings.remote.onSearchChange('B2'));
  await waitFor(() =>
    expect(getBuildings).toHaveBeenLastCalledWith(
      propertyId,
      expect.objectContaining({ page: 1, pageSize: 50, search: 'B2' }),
      expect.any(AbortSignal),
    ),
  );
  await waitFor(() =>
    expect(hook.result.current.buildings.data).toEqual([selected, extra]),
  );
  hook.client.clear();
});

test.each([401, 403, 404])(
  'authorization/missing scope %i hides cached options and pinned labels',
  async (status) => {
    vi.mocked(getBuildings)
      .mockResolvedValueOnce(page([selected]))
      .mockRejectedValueOnce({ status });
    const hook = mount(selected.id);
    await waitFor(() =>
      expect(hook.result.current.buildings.remote.hasMore).toBe(true),
    );
    await act(async () => {
      await hook.result.current.buildings.fetchNextPage();
    });
    await waitFor(() => expect(hook.result.current.buildings.data).toEqual([]));
    expect(hook.result.current.buildings.isError).toBe(true);
    await waitFor(() =>
      expect(hook.result.current.buildings.remote.hasMore).toBe(false),
    );
    expect(hook.result.current.building.data).toBeUndefined();
    hook.client.clear();
  },
);

test.each([401, 403, 404])(
  'Floor authority failure %i cannot repin a cached Floor label',
  async (status) => {
    const floor = {
      ...selected,
      id: '40000000-0000-4000-8000-000000000001',
      buildingId: selected.id,
      displayOrder: 1,
    };
    vi.mocked(floorsApi.detail).mockResolvedValue(floor);
    vi.mocked(getFloors)
      .mockResolvedValueOnce({ ...page([floor]), items: [floor] })
      .mockRejectedValueOnce({ status });
    const hook = mount(selected.id, floor.id);
    await waitFor(() =>
      expect(hook.result.current.floors.data).toEqual([floor]),
    );
    await act(async () => {
      await hook.result.current.floors.fetchNextPage();
    });
    await waitFor(() => expect(hook.result.current.floors.data).toEqual([]));
    expect(hook.result.current.floor.data).toBeUndefined();
    expect(hook.result.current.floors.isError).toBe(true);
    expect(hook.result.current.building.data).toEqual(selected);
    hook.client.clear();
  },
);
