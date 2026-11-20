import { beforeEach, expect, test, vi } from 'vitest';

import {
  AttachmentConversionError,
  needsConversion,
  prepareAttachmentFile,
} from './convert-attachment';

// A plain function, not vi.fn: Vitest reports a rejecting vi.fn as an unhandled rejection.
let convert: (args: unknown) => Promise<Blob> = async () => new Blob();
let calls: unknown[] = [];
vi.mock('heic-to/csp', () => ({
  heicTo: (args: unknown) => {
    calls.push(args);

    return convert(args);
  },
}));

const file = (name: string, type = '') =>
  new File([new Uint8Array([1, 2, 3])], name, { type });

beforeEach(() => {
  calls = [];
  convert = async () => new Blob();
});

test('only HEIC, HEIF and TIFF files are converted', () => {
  expect(needsConversion(file('a.HEIC'))).toBe(true);
  expect(needsConversion(file('a.heif'))).toBe(true);
  expect(needsConversion(file('scan', 'image/heic'))).toBe(true);
  expect(needsConversion(file('a.tif'))).toBe(true);
  expect(needsConversion(file('a.TIFF'))).toBe(true);
  expect(needsConversion(file('scan', 'image/tiff'))).toBe(true);
  expect(needsConversion(file('a.jpg', 'image/jpeg'))).toBe(false);
  expect(needsConversion(file('a.pdf', 'application/pdf'))).toBe(false);
  expect(needsConversion(file('a.png'))).toBe(false);
});

test('a file that needs no conversion is returned as it is', async () => {
  const jpeg = file('front.jpg', 'image/jpeg');

  await expect(prepareAttachmentFile(jpeg)).resolves.toBe(jpeg);
  expect(calls).toHaveLength(0);
});

test('a HEIC file becomes a JPEG named after it', async () => {
  convert = async () => new Blob([new Uint8Array([9, 9])]);

  const converted = await prepareAttachmentFile(file('IMG_0001.HEIC'));

  expect(calls).toEqual([
    expect.objectContaining({ type: 'image/jpeg', quality: 0.92 }),
  ]);
  expect(converted.name).toBe('IMG_0001.jpg');
  expect(converted.type).toBe('image/jpeg');
  expect(converted.size).toBe(2);
});

test('a failed conversion becomes one error type with the cause kept', async () => {
  convert = async () => {
    throw new Error('bad image');
  };

  const failure = await prepareAttachmentFile(file('x.heic')).catch(
    (error: unknown) => error,
  );

  expect(failure instanceof AttachmentConversionError).toBe(true);
  expect(String((failure as Error).cause)).toBe('Error: bad image');
});

test('a TIFF with no readable page is a conversion error', async () => {
  const tiff = file('x.tiff');
  tiff.arrayBuffer = () => Promise.resolve(new ArrayBuffer(0));

  await expect(prepareAttachmentFile(tiff)).rejects.toBeInstanceOf(
    AttachmentConversionError,
  );
});
