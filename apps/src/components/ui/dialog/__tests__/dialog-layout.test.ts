import { describe, expect, test } from 'vitest';

import { expectDistinctActions } from '@/testing/test-utils';

/**
 * Feature dialogs leave the frame, the blocks and the scrolling to the shared dialog parts, so
 * their own classes stay inside a group: 4px and 8px. Messages come from `FieldError`, `Alert`
 * or `ImpactNote`, never a hand-made `role="alert"`; feature pages keep the same
 * message rule. A line that needs otherwise says why with a
 * `dialog-layout: <reason>` comment on it or on the line above.
 */
const sources = import.meta.glob<string>('/src/features/**/*dialog*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

// Pages follow the same message rule as dialogs.
const featureSources = import.meta.glob<string>(
  ['/src/features/**/*.tsx', '!**/*.test.tsx', '!**/*.stories.tsx'],
  { query: '?raw', import: 'default', eager: true },
);

const outOfScale =
  /(?<![\w-])(?:max-h-[\w.[\]%-]+|max-w-(?!full\b|none\b)[\w.[\]%-]+|(?:space-[xy]|gap(?:-[xy])?|[pm][trblxy]?)-(?:[3-9]|1\d|2\d|3\d|4\d)(?![\w.]))/g;

const ownMessage = /role="alert"/g;

const findLayoutProblems = (source: string) => {
  const lines = source.split('\n');

  return lines.flatMap((line, index) => {
    if (
      /dialog-layout:/.test(line) ||
      /dialog-layout:/.test(lines[index - 1] ?? '')
    )
      return [];
    const found = [
      ...(line.match(outOfScale) ?? []),
      ...(line.match(ownMessage) ?? []),
    ];

    return found.length ? [`${index + 1}: ${found.join(' ')}`] : [];
  });
};

describe('feature dialog layout', () => {
  test('flags spacing outside a group and its own scroll limits', () => {
    expect(
      findLayoutProblems(`<div className="space-y-4 gap-2 max-h-80">`),
    ).toEqual(['1: space-y-4 max-h-80']);
    expect(
      findLayoutProblems(
        `// dialog-layout: the preview keeps a fixed height\n<div className="max-h-80">`,
      ),
    ).toEqual([]);
    expect(
      findLayoutProblems(`<div className="gap-form py-table-cell-y gap-1.5">`),
    ).toEqual([]);
    expect(
      findLayoutProblems(`<p role="alert" className="text-body">`),
    ).toEqual(['1: role="alert"']);
  });

  test.each(Object.entries(sources))(
    '%s keeps to the shared spacing',
    (_, source) => {
      expect(findLayoutProblems(source)).toEqual([]);
    },
  );
});

test.each(Object.entries(featureSources))(
  '%s shows messages through the shared parts',
  (_, source) => {
    expect(source.match(/role="alert"/g)).toBeNull();
  },
);

test('dialog buttons never share their first word', () => {
  const dialog = document.createElement('div');
  dialog.innerHTML =
    '<button aria-label="Đóng hộp thoại">x</button><button>Đóng</button><button>Hủy nháp</button>';
  expect(() => expectDistinctActions(dialog)).not.toThrow();

  dialog.innerHTML = '<button>Hủy</button><button>Hủy nháp</button>';
  expect(() => expectDistinctActions(dialog)).toThrow(/hủy/);
});
