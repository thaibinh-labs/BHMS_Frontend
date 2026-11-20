export type FileProblem = 'empty' | 'tooLarge' | 'unsupported';

export type FileRules = {
  maxBytes: number;
  /** Lower-case extensions without the dot. */
  extensions: readonly string[];
};

/**
 * A quick check by name and size, to save a pointless upload. Browsers often leave `type` empty
 * (HEIC, for one), so the name decides here, and the server judges the real bytes.
 */
export const checkFile = (
  file: { name: string; size: number },
  { maxBytes, extensions }: FileRules,
): FileProblem | null => {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (file.size <= 0) return 'empty';
  if (file.size > maxBytes) return 'tooLarge';

  return extensions.includes(extension) ? null : 'unsupported';
};

/** Formats a browser can draw. Anything else is offered for download only. */
export const isPreviewableImage = (contentType: string) =>
  ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'].includes(
    contentType,
  );
