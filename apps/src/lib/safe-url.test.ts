// @vitest-environment node
import { parseAppPath } from './safe-url';

const inApp = (pathname: string) =>
  pathname === '/app' || pathname.startsWith('/app/');

test.each([
  ['/app/x', '/app/x'],
  ['/app/x?tab=a#top', '/app/x?tab=a#top'],
  ['//evil', null],
  ['https://evil.test/app', null],
  ['https:/app', null],
  ['\\evil', null],
  ['/\\evil', null],
  ['/app\n', null],
  ['/app\u0000x', null],
  ['/login', null],
  ['/app/x?returnTo=%2Fapp%2Fy', '/app/x?returnTo=%2Fapp%2Fy'],
  ['/app/x?returnTo=%2F%2Fevil', null],
  ['/app/x?returnTo=https%3A%2F%2Fevil', null],
  [null, null],
  ['', null],
])('T7: parseAppPath(%j) is %j', (value, expected) => {
  expect(parseAppPath(value, inApp)).toBe(expected);
});
