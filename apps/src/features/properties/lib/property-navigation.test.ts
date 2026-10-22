import {
  hierarchyParentReturnHref,
  buildingHref,
  propertyHref,
  propertyReturnHref,
  propertyRouteContext,
} from './property-navigation';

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
  `/app/properties/${id}/rooms/${buildingId}`,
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
