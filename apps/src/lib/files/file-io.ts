const read = <T extends string | ArrayBuffer>(
  file: Blob,
  start: (reader: FileReader) => void,
) =>
  new Promise<T>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as T);
    reader.onerror = () => reject(reader.error);
    start(reader);
  });

/** FileReader works in every browser and in the test DOM, which has no `arrayBuffer()`. */
export const readAsArrayBuffer = (file: Blob) =>
  read<ArrayBuffer>(file, (reader) => reader.readAsArrayBuffer(file));

/** A `data:` URL, which a page that forbids `blob:` images can still show. */
export const readAsDataUrl = (file: Blob) =>
  read<string>(file, (reader) => reader.readAsDataURL(file));

/** Saves the file's data under a name, as a download. */
export const saveFile = (data: Blob, name: string) => {
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};
