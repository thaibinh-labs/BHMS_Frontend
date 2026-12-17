// @vitest-environment node
import {
  structureHref,
  workspaceRoomsHref,
} from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { parseRoomListFilters } from '@/features/properties/navigation/room-list-scope';
import {
  selectStructureBuilding,
  selectStructureFloor,
  structureBranchParams,
  structureBranches,
  updateStructureBranch,
  writeStructureBranchParams,
} from '@/features/properties/navigation/structure-search';
import {
  canonicalStructureSearch,
  parseStructureSearch,
  validWorkspaceSearch,
} from '@/lib/property-workspace-search';

const p = '10000000-0000-4000-8000-000000000001';
const b = '30000000-0000-4000-8000-000000000001';
const f = '40000000-0000-4000-8000-000000000001';

test('multiple branches retain independent selections, filters and legacy return URLs', () => {
  const original = new URLSearchParams(
    `tab=structure&structureBuildingId=${b}&structureFloorId=${f}&structureFloorQ=Upper&structureRoomPage=3&roomQ=KEEP`,
  );
  const opened = updateStructureBranch(original, p, (branch) => ({
    ...branch,
    open: true,
    floorId: p,
  }));
  const collapsed = updateStructureBranch(opened, b, (branch) => ({
    ...branch,
    open: false,
  }));
  const reopened = updateStructureBranch(collapsed, b, (branch) => ({
    ...branch,
    open: true,
  }));
  expect(structureBranches(reopened)).toEqual(
    expect.arrayContaining([
      { buildingId: b, open: true, floorId: f, q: 'Upper', roomPage: 3 },
      { buildingId: p, open: true, floorId: p },
    ]),
  );
  expect(reopened.get('structureFloorId')).toBe(f);
  const projected = structureBranchParams(reopened, p);
  projected.set('structureFloorQ', 'SECOND');
  const filtered = writeStructureBranchParams(reopened, p, projected);
  expect(structureBranchParams(filtered, b).get('structureFloorQ')).toBe(
    'Upper',
  );
  expect(filtered.get('roomQ')).toBe('KEEP');
  expect(validWorkspaceSearch(filtered)).toBe(true);
  const target = `/app/properties/${p}?propertyId=${p}&${filtered}`;
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(target)}`, '/', p),
  ).toBe(target);
  // History entries remain immutable and can be revisited without merging newer state.
  expect(
    structureBranches(collapsed).find((branch) => branch.buildingId === b)
      ?.open,
  ).toBe(false);
  expect(original.has('structureBranches')).toBe(false);
});

test.each([
  'not-json',
  JSON.stringify([
    { buildingId: b, open: true },
    { buildingId: b, open: false },
  ]),
  JSON.stringify([{ buildingId: 'invalid', open: true }]),
  JSON.stringify([{ buildingId: b, open: 'true' }]),
  JSON.stringify([{ buildingId: b, open: true, page: 0 }]),
  JSON.stringify([{ buildingId: b, open: true, status: 'unknown' }]),
])('branch URL validation rejects malformed state: %s', (value) => {
  const params = new URLSearchParams({ structureBranches: value });
  expect(parseStructureSearch(params).valid).toBe(false);
  expect(validWorkspaceSearch(params)).toBe(false);
});

test('old Structure aliases canonicalize without touching Room criteria or pagination', () => {
  const source = new URLSearchParams(
    `tab=structure&q=A&page=2&floorQ=Upper&floorPage=3&roomQ=101&roomPage=4&structureBuildingId=${b}`,
  );
  const result = parseStructureSearch(source);
  expect(result.valid).toBe(true);
  expect(result.params.get('structureBuildingQ')).toBe('A');
  expect(result.input).toMatchObject({
    structureBuildingPage: 2,
    structureFloorQ: 'Upper',
    structureFloorPage: 3,
  });
  expect(result.params.get('roomPage')).toBe('4');
  expect(source.has('q')).toBe(true);
  expect(result.params.has('q')).toBe(false);
  expect(canonicalStructureSearch(result.params).params.toString()).toBe(
    result.params.toString(),
  );
});

test.each([
  'q=A&structureBuildingQ=B',
  'q=A&q=B',
  'structureFloorPage=0',
  'structureIndependentPageSize=101',
  'structureRoomPage=1.5',
  `structureFloorId=${f}`,
  'structureBuildingId=00000000-0000-0000-0000-000000000000',
  `structureBuildingId=${b}&structureBuildingId=${b}`,
])('invalid Structure state is never silently repaired: %s', (query) => {
  expect(parseStructureSearch(new URLSearchParams(query)).valid).toBe(false);
});

test('Building and Floor selections clear only dependent state', () => {
  const source = new URLSearchParams(
    `structureBuildingId=${b}&structureFloorId=${f}&structureFloorQ=X&structureFloorPage=2&structureRoomPage=3&structureIndependentPage=4&structureBuildingPage=5&roomPage=6`,
  );
  const building = selectStructureBuilding(source, p);
  expect(building.has('structureFloorId')).toBe(false);
  expect(building.has('structureFloorQ')).toBe(false);
  expect(building.has('structureRoomPage')).toBe(false);
  expect(building.get('structureIndependentPage')).toBe('4');
  expect(building.get('structureBuildingPage')).toBe('5');
  expect(building.get('roomPage')).toBe('6');
  const floor = selectStructureFloor(source, p);
  expect(floor.get('structureBuildingId')).toBe(b);
  expect(floor.has('structureRoomPage')).toBe(false);
  expect(floor.get('structureIndependentPage')).toBe('4');
  expect(selectStructureBuilding(source, '').has('structureBuildingId')).toBe(
    false,
  );
});

test('independent Room URL input is strict and cannot broaden fixed hierarchy scope', () => {
  const scope = { kind: 'property' as const, propertyId: p };
  expect(
    parseRoomListFilters('?roomIndependentOnly=false', scope).input,
  ).toStrictEqual({ page: 1, pageSize: 20 });
  expect(
    parseRoomListFilters('?roomIndependentOnly=true', scope).input
      .independentOnly,
  ).toBe(true);
  for (const query of [
    '?roomIndependentOnly=1',
    '?roomIndependentOnly=true&roomIndependentOnly=false',
    `?roomIndependentOnly=true&roomBuildingId=${b}`,
    `?roomIndependentOnly=true&roomFloorId=${f}`,
  ])
    expect(parseRoomListFilters(query, scope).valid).toBe(false);
  expect(
    parseRoomListFilters('?roomIndependentOnly=true', {
      kind: 'building',
      propertyId: p,
      buildingId: b,
    }).valid,
  ).toBe(false);
});

test('Structure return/Audit validation supports all new state and rejects contradictions', () => {
  const target = `/app/properties/${p}?propertyId=${p}&tab=structure&structureBuildingId=${b}&structureFloorId=${f}&structureIndependentPage=2&structureRoomPage=3&structureBuildingPage=4&structureFloorPage=5`;
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(target)}`, '/', p),
  ).toBe(target);
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(target)}`, '/', b),
  ).toBe('/');
  expect(
    validWorkspaceSearch(
      new URLSearchParams(`roomIndependentOnly=true&roomBuildingId=${b}`),
    ),
  ).toBe(false);
  expect(structureHref(p, b, '', f)).toContain(`structureFloorId=${f}`);
});

test('explicit explorer handoffs replace valid location filters but preserve other criteria', () => {
  const source = `?roomBuildingId=${b}&roomFloorId=${f}&roomQ=101&roomPage=4&roomPreviewId=${p}`;
  const independent = new URL(
    workspaceRoomsHref({ kind: 'independent', propertyId: p }, source)!,
    'https://bhms.local',
  );
  expect(independent.searchParams.get('roomIndependentOnly')).toBe('true');
  expect(independent.searchParams.has('roomBuildingId')).toBe(false);
  expect(independent.searchParams.has('roomPage')).toBe(false);
  expect(independent.searchParams.has('roomPreviewId')).toBe(false);
  expect(independent.searchParams.get('roomQ')).toBe('101');
  const floor = new URL(
    workspaceRoomsHref(
      { kind: 'floor', propertyId: p, buildingId: b, floorId: f },
      '?roomIndependentOnly=true',
    )!,
    'https://bhms.local',
  );
  expect(floor.searchParams.has('roomIndependentOnly')).toBe(false);
  expect(floor.searchParams.get('roomFloorId')).toBe(f);
  expect(
    workspaceRoomsHref(
      { kind: 'independent', propertyId: p },
      '?roomIndependentOnly=invalid',
    ),
  ).toBeNull();
});
