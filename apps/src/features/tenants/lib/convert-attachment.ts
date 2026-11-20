/** Phone cameras and scanners produce these; a browser cannot draw them, so they become JPEG. */
const heicType = /^image\/(heic|heif)$/i;
const tiffType = /^image\/tiff?$/i;

const extensionOf = (name: string) =>
  name.split('.').pop()?.toLowerCase() ?? '';

const isHeic = (file: File) =>
  heicType.test(file.type) || ['heic', 'heif'].includes(extensionOf(file.name));

const isTiff = (file: File) =>
  tiffType.test(file.type) || ['tif', 'tiff'].includes(extensionOf(file.name));

/** A little under lossless, so the JPEG stays within the 5 MB limit for a normal photo. */
const jpegQuality = 0.92;

export class AttachmentConversionError extends Error {}

const jpegName = (name: string) =>
  `${name.replace(/\.[^.]*$/, '') || 'document'}.jpg`;

const toFile = (blob: Blob, name: string) =>
  new File([blob], jpegName(name), { type: 'image/jpeg' });

const drawToJpeg = (rgba: Uint8Array, width: number, height: number) =>
  new Promise<Blob>((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return reject(new AttachmentConversionError());
    context.putImageData(
      new ImageData(new Uint8ClampedArray(rgba), width, height),
      0,
      0,
    );
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new AttachmentConversionError()),
      'image/jpeg',
      jpegQuality,
    );
  });

/** The `csp` build avoids `eval`, so it runs under the page's `script-src 'self'`. */
const convertHeic = async (file: File) => {
  const { heicTo } = await import('heic-to/csp');

  return toFile(
    await heicTo({ blob: file, type: 'image/jpeg', quality: jpegQuality }),
    file.name,
  );
};

/** Only the first page of a multi-page TIFF is kept. */
const convertTiff = async (file: File) => {
  const UTIF = await import('utif2');
  const bytes = await file.arrayBuffer();
  const [page] = UTIF.decode(bytes);
  if (!page) throw new AttachmentConversionError();
  UTIF.decodeImage(bytes, page);

  return toFile(
    await drawToJpeg(UTIF.toRGBA8(page), page.width, page.height),
    file.name,
  );
};

/**
 * HEIC/HEIF and TIFF become JPEG in the browser, before upload. Everything else is returned as
 * it is: the server judges the real bytes. The converters load only when such a file is chosen.
 */
export const prepareAttachmentFile = async (file: File): Promise<File> => {
  try {
    if (isHeic(file)) return await convertHeic(file);
    if (isTiff(file)) return await convertTiff(file);
  } catch (cause) {
    throw cause instanceof AttachmentConversionError
      ? cause
      : new AttachmentConversionError(undefined, { cause });
  }

  return file;
};

/** Whether the file will be converted, so the panel can say so while it works. */
export const needsConversion = (file: File) => isHeic(file) || isTiff(file);
