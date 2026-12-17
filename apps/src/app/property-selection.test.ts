// @vitest-environment node
import { resolvePropertySelection } from './property-selection';

const p1 = { id: 'p1' };
const p2 = { id: 'p2' };

test.each([
  ['none discovered', [], null, 'none', null],
  ['one discovered', [p1], null, 'none', 'p1'],
  ['many discovered', [p1, p2], null, 'none', 'p1'],
  ['a readable remembered Property', [p1, p2], 'p2', 'available', 'p2'],
  ['a revoked remembered Property', [p1, p2], 'p9', 'revoked', 'p1'],
  ['a pending remembered check', [p1], 'p2', 'pending', undefined],
] as const)(
  '%s',
  (_name, discovered, remembered, rememberedCheck, expected) => {
    expect(
      resolvePropertySelection({ discovered, remembered, rememberedCheck }),
    ).toBe(expected);
  },
);
