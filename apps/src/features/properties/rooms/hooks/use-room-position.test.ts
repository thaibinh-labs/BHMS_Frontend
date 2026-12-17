// @vitest-environment node
import { QueryClient } from '@tanstack/react-query';

import { propertyKeys } from '@/features/properties/api/property-keys';
import { roomPositionCache } from '@/features/properties/rooms/hooks/use-room-position';

it('clears saved positions when the old session cache is removed outside the workspace', () => {
  const client = new QueryClient();
  const cache = roomPositionCache(client);
  cache.owner = 'actor-a:revision-a';
  cache.positions.set('saved-list', { top: 250, left: 80 });
  const key = propertyKeys.rooms(
    { id: 'actor-a', accessVersion: 'revision-a' },
    'property',
    {},
  );
  client.setQueryData(key, {});
  client.removeQueries({ queryKey: key });
  expect(cache.positions.size).toBe(0);
  expect(cache.owner).toBeUndefined();
  client.clear();
});

it('isolates query clients and ignores delayed removal of an earlier revision', () => {
  const client = new QueryClient();
  const other = new QueryClient();
  const cache = roomPositionCache(client);
  cache.owner = 'actor-a:revision-b';
  cache.positions.set('saved-list', { top: 250, left: 80 });
  const key = propertyKeys.rooms(
    { id: 'actor-a', accessVersion: 'revision-a' },
    'property',
    {},
  );
  client.setQueryData(key, {});
  client.removeQueries({ queryKey: key });
  expect(cache.positions.size).toBe(1);
  expect(roomPositionCache(other).positions.size).toBe(0);
  client.clear();
  other.clear();
});
