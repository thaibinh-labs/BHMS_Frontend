import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Keep caller overrides working for the semantic utilities in tailwind.config.cjs.
const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      borderRadius: ['control', 'card', 'overlay', 'detail'],
      spacing: [
        'card',
        'operational',
        'page',
        'section',
        'toolbar',
        'form',
        'table-cell-x',
        'table-cell-y',
      ],
    },
    classGroups: {
      h: [{ h: ['control', 'touch', 'table-row'] }],
      'max-w': [{ 'max-w': ['page'] }],
      'font-size': [
        {
          text: [
            'page-title',
            'section-title',
            'body',
            'label',
            'table',
            'metadata',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return mergeClasses(clsx(inputs));
}
