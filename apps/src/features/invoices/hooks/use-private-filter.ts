import * as React from 'react';

/**
 * A filter on personal data, such as a recipient name. It stays in memory only, never in
 * the URL; query keys take its `id`, an opaque number per submission, instead of the text.
 */
export const usePrivateFilter = () => {
  const [draft, setDraft] = React.useState('');
  const submissions = React.useRef(0);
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
          ? { id: (submissions.current += 1), text: text.trim() }
          : { id: 'none', text: '' },
      ),
  };
};
