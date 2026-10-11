import {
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
