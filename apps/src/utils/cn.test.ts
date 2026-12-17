// @vitest-environment node
import { cn } from './cn';

test.each([
  ['rounded-control rounded-lg', 'rounded-lg'],
  ['rounded-lg rounded-card', 'rounded-card'],
  ['rounded-card rounded-overlay', 'rounded-overlay'],
  ['rounded-detail rounded-sm', 'rounded-sm'],
  ['p-card p-0', 'p-0'],
  ['h-control h-touch', 'h-touch'],
  ['max-w-page max-w-md', 'max-w-md'],
  ['text-page-title text-sm', 'text-sm'],
  ['text-metadata text-body', 'text-body'],
])(
  'respects caller overrides for semantic utilities: %s',
  (classes, expected) => {
    expect(cn(classes)).toBe(expected);
  },
);

test('keeps directional padding and text colors alongside semantic roles', () => {
  expect(cn('p-card', 'pt-0', 'text-body', 'text-foreground')).toBe(
    'p-card pt-0 text-body text-foreground',
  );
  expect(cn('text-metadata', 'text-muted-foreground')).toBe(
    'text-metadata text-muted-foreground',
  );
});
