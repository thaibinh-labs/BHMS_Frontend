// @vitest-environment node
import {
  buildingHref,
  propertyHref,
  scopedRoomsHref,
  structureHref,
} from '@/features/properties/navigation/property-links';
import {
  hierarchyParentReturnHref,
  propertyReturnHref,
} from '@/features/properties/navigation/property-return';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';

const id = '11111111-1111-4111-8111-111111111111';

test('directory and creation are independent of remembered scope', () => {
  expect(
    propertyRouteContext('/app/properties', '?propertyId=revoked').kind,
  ).toBe('directory');
  expect(propertyRouteContext('/app/properties/new', '?scope=all').kind).toBe(
    'create',
  );
});

test('canonicalize missing scope but reject explicit mismatches before requests', () => {
  expect(propertyRouteContext(`/app/properties/${id}`, '')).toMatchObject({
    kind: 'selected',
    propertyId: id,
    canonical: false,
  });
  expect(propertyRouteContext(`/app/properties/${id}`, '?scope=all').kind).toBe(
    'invalid',
  );
  expect(
    propertyRouteContext(`/app/properties/${id}`, '?propertyId=wrong').kind,
  ).toBe('invalid');
  expect(propertyRouteContext('/app/properties/wrong', '').kind).toBe(
    'invalid',
  );
});

test('retain list return filters and reject external or cross-scope returns', () => {
  expect(
    propertyReturnHref(
      '?returnTo=' + encodeURIComponent('/app/properties?q=A&page=2'),
    ),
  ).toBe('/app/properties?q=A&page=2');
  expect(
    propertyReturnHref(
      '?returnTo=' + encodeURIComponent('https://evil.example/app/properties'),
    ),
  ).toBe('/app/properties');
  expect(propertyHref(id)).toContain(`propertyId=${id}`);
});

test('nested returns preserve only the immediate parent list and its query state', () => {
  const p = '10000000-0000-4000-8000-000000000001';
  const parent = `/app/properties/${p}?propertyId=${p}`;
  const accepted = `${parent}&q=Wing&page=2&status=inactive`;
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(accepted)}`,
      parent,
      p,
    ),
  ).toBe(accepted);
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(buildingHref(p, 'new'))}`,
      parent,
      p,
    ),
  ).toBe(parent);
});

test('nested identity comes only from the path; legacy query branch markers are rejected', () => {
  const building = '30000000-0000-4000-8000-000000000001';
  expect(
    propertyRouteContext(
      `/app/properties/${id}/buildings/${building}`,
      `?propertyId=${id}&buildingId=${building}`,
    ).kind,
  ).toBe('invalid');
  expect(
    propertyRouteContext(
      `/app/properties/${id}`,
      `?propertyId=${id}&floorId=other`,
    ).kind,
  ).toBe('invalid');
});

const buildingId = '30000000-0000-4000-8000-000000000001';
const floorId = '40000000-0000-4000-8000-000000000001';

test('workspace modes and Structure parameters stay on the property route', () => {
  expect(
    propertyRouteContext(`/app/properties/${id}`, `?propertyId=${id}&tab=info`)
      .kind,
  ).toBe('selected');
  expect(
    propertyRouteContext(
      `/app/properties/${id}/buildings/${buildingId}`,
      `?propertyId=${id}&structureBuildingId=${buildingId}`,
    ).kind,
  ).toBe('invalid');
  const destination = `/app/properties/${id}?propertyId=${id}&tab=structure&structureBuildingId=${buildingId}&q=A&floorQ=2&floorPage=3`;
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(destination)}`, '/', id),
  ).toBe(destination);
  expect(
    propertyReturnHref(
      `?returnTo=${encodeURIComponent(destination + '&floorPage=4')}`,
      '/',
      id,
    ),
  ).toBe('/');
});

test('configuration room links retain criteria but reject conflicting scope', () => {
  const scope = { kind: 'floor', propertyId: id, buildingId, floorId } as const;
  const href = scopedRoomsHref(
    scope,
    '?roomQ=101&roomStatus=available&roomPage=5',
  )!;
  const params = new URL(href, 'https://bhms.local').searchParams;
  expect(params.get('roomBuildingId')).toBe(buildingId);
  expect(params.get('roomFloorId')).toBe(floorId);
  expect(params.get('roomQ')).toBe('101');
  expect(params.has('roomPage')).toBe(false);
  expect(scopedRoomsHref(scope, `?roomBuildingId=${id}`)).toBeNull();
  expect(scopedRoomsHref(scope, '?roomPage=zero')).toBeNull();
  expect(
    structureHref(id, buildingId, '?q=Upper&status=inactive&page=2'),
  ).toContain('structureFloorQ=Upper');
});

test('Floor details and forms can return to their containing inline Structure list only', () => {
  const parent = buildingHref(id, buildingId);
  const workspace = `/app/properties/${id}?propertyId=${id}&tab=structure&structureBuildingId=${buildingId}&floorQ=Upper&floorPage=2`;
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(workspace)}`,
      parent,
      id,
    ),
  ).toBe(workspace);
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(workspace.replace(buildingId, floorId))}`,
      parent,
      id,
    ),
  ).toBe(parent);
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(workspace.replace('tab=structure', 'tab=rooms'))}`,
      parent,
      id,
    ),
  ).toBe(parent);
});

test('Floor return accepts its open secondary branch while rejecting closed or malformed branch state', () => {
  const parent = buildingHref(id, buildingId);

  const target = (open: boolean) => {
    const params = new URLSearchParams({
      propertyId: id,
      tab: 'structure',
      structureBuildingId: floorId,
      structureBranches: JSON.stringify([{ buildingId, open, floorId }]),
    });

    return `/app/properties/${id}?${params}`;
  };

  const workspace = target(true);
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(workspace)}`,
      parent,
      id,
    ),
  ).toBe(workspace);
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(target(false))}`,
      parent,
      id,
    ),
  ).toBe(parent);
  const malformed = workspace.replace(
    encodeURIComponent('"open":true'),
    encodeURIComponent('"open":"true"'),
  );
  expect(
    hierarchyParentReturnHref(
      `?returnTo=${encodeURIComponent(malformed)}`,
      parent,
      id,
    ),
  ).toBe(parent);
});

const selectedSurfaces = [
  { path: `/app/properties/${id}`, target: 'property-detail' },
  { path: `/app/properties/${id}/buildings/new`, target: 'building-create' },
  {
    path: `/app/properties/${id}/buildings/${buildingId}`,
    target: 'building-detail',
    buildingId,
  },
  {
    path: `/app/properties/${id}/buildings/${buildingId}/floors/new`,
    target: 'floor-create',
    buildingId,
  },
  {
    path: `/app/properties/${id}/buildings/${buildingId}/floors/${floorId}`,
    target: 'floor-detail',
    buildingId,
    floorId,
  },
];

test.each(selectedSurfaces)(
  'parses $target with named identity and canonical scope',
  ({ path, ...target }) => {
    for (const suffix of ['', '/']) {
      expect(propertyRouteContext(`${path}${suffix}`, '')).toEqual({
        kind: 'selected',
        propertyId: id,
        canonical: false,
        ...target,
      });
      expect(
        propertyRouteContext(
          `${path}${suffix}`,
          `?propertyId=${id}&q=Wing&page=2`,
        ),
      ).toEqual({
        kind: 'selected',
        propertyId: id,
        canonical: true,
        ...target,
      });
    }
  },
);

test.each(selectedSurfaces)(
  'rejects contradictory scope on $target',
  ({ path }) => {
    for (const search of [
      '?scope=all',
      `?propertyId=${buildingId}`,
      `?propertyId=${id}&propertyId=${id}`,
      '?propertyId=',
      `?propertyId=${id}&scope=`,
      `?buildingId=${buildingId}`,
      `?floorId=${floorId}`,
    ])
      expect(propertyRouteContext(path, search)).toEqual({ kind: 'invalid' });
  },
);

test.each([
  '/app/properties/not-a-uuid',
  `/app/properties/${id}/buildings`,
  `/app/properties/${id}/buildings/not-a-uuid`,
  `/app/properties/${id}/buildings/new/floors/new`,
  `/app/properties/${id}/buildings/${buildingId}/floors`,
  `/app/properties/${id}/buildings/${buildingId}/rooms/${floorId}`,
  `/app/properties/${id}/buildings/${buildingId}/floors/not-a-uuid`,
  `/app/properties/${id}/buildings/${buildingId}/floors/${floorId}/extra`,
])('rejects unsupported or malformed nested identity: %s', (path) => {
  expect(propertyRouteContext(path, '')).toEqual({ kind: 'invalid' });
});

test.each(['/app/property', '/app/properties-other', '/app/users'])(
  'keeps unrelated routes outside Property interpretation: %s',
  (path) => {
    expect(propertyRouteContext(path, '')).toEqual({ kind: 'other' });
  },
);
