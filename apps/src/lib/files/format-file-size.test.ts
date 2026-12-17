// @vitest-environment node
import { expect, test } from 'vitest';

import { formatFileSize } from './format-file-size';

test('sizes show in KB below a megabyte and in MB above', () => {
  expect(formatFileSize(10, 'en')).toBe('1 KB');
  expect(formatFileSize(2048, 'en')).toBe('2 KB');
  expect(formatFileSize(1.5 * 1024 * 1024, 'en')).toBe('1.5 MB');
  expect(formatFileSize(5 * 1024 * 1024, 'vi')).toMatch(/^5 MB$/);
});
