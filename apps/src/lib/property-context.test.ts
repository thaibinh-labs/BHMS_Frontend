import {
  clearRememberedProperties,
  rememberedPropertyKey,
} from './property-context';

test('clearing remembered Properties removes only their keys', () => {
  sessionStorage.setItem(rememberedPropertyKey('a'), 'p1');
  sessionStorage.setItem(rememberedPropertyKey('b'), 'p2');
  sessionStorage.setItem('bhms.other', 'keep');

  clearRememberedProperties();

  expect(sessionStorage.getItem(rememberedPropertyKey('a'))).toBeNull();
  expect(sessionStorage.getItem(rememberedPropertyKey('b'))).toBeNull();
  expect(sessionStorage.getItem('bhms.other')).toBe('keep');
  sessionStorage.clear();
});
