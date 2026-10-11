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
