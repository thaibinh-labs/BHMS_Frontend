// @vitest-environment node
import { expect, test } from 'vitest';

import { checkFile, isPreviewableImage } from './file-rules';

const rules = { maxBytes: 100, extensions: ['png', 'pdf'] };
const file = (name: string, size = 10) => ({ name, size });

test('a file is judged by size first and then by its extension', () => {
  expect(checkFile(file('a.PNG'), rules)).toBeNull();
  expect(checkFile(file('a.pdf', 100), rules)).toBeNull();
  expect(checkFile(file('a.png', 0), rules)).toBe('empty');
  expect(checkFile(file('a.png', 101), rules)).toBe('tooLarge');
  expect(checkFile(file('a.html'), rules)).toBe('unsupported');
  expect(checkFile(file('noextension'), rules)).toBe('unsupported');
});

test('only formats a browser can draw are previewed', () => {
  expect(isPreviewableImage('image/png')).toBe(true);
  expect(isPreviewableImage('image/heif')).toBe(false);
  expect(isPreviewableImage('image/tiff')).toBe(false);
  expect(isPreviewableImage('application/pdf')).toBe(false);
});
