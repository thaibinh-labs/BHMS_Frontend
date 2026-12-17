// @vitest-environment node
// A list builds its search form with `FilterBar`, so every list shares one layout, one control
// height and one footer for the buttons. Writing `role="search"` by hand brings the old drift back.
const sources = import.meta.glob<string>('/src/features/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

test('no feature writes its own search form', () => {
  const handWritten = Object.entries(sources)
    .filter(([path]) => !/\.(test|stories)\.tsx$/.test(path))
    .filter(([, source]) => source.includes('role="search"'))
    .map(([path]) => path.replace('/src/', ''));

  expect(handWritten).toEqual([]);
});
