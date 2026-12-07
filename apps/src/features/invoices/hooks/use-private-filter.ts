import * as React from 'react';

// Opaque id per submitted value: a query key must not carry the value itself.
let submissions = 0;

/**
 * A filter on personal data, such as a recipient name. It stays in memory only, never in
 * the URL; query keys take its `id` instead of the text.
 */
export const usePrivateFilter = () => {
  const [draft, setDraft] = React.useState('');
  const [applied, setApplied] = React.useState<{
    id: 'none' | number;
    text: string;
  }>({ id: 'none', text: '' });

  return {
    draft,
    setDraft,
    applied,
    apply: (text: string) =>
      setApplied(
        text.trim()
          ? { id: (submissions += 1), text: text.trim() }
          : { id: 'none', text: '' },
      ),
  };
};
