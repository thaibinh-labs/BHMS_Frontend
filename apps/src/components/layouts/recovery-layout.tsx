import { useEffect, useId, useRef, type ReactNode } from 'react';

import { Head } from '@/components/seo';

/** Standalone recovery must also work before the router and app providers exist. */
export const RecoveryLayout = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => {
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [title]);

  return (
    <main
      aria-labelledby={headingId}
      className="flex min-h-dvh min-w-0 items-center justify-center bg-brand-gradient p-content"
    >
      <Head title={title} />
      <div className="recovery-surface flex w-full min-w-0 max-w-page-narrow flex-col items-center gap-4 text-center">
        <h1
          ref={heading}
          id={headingId}
          tabIndex={-1}
          className="break-words text-page-title focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {title}
        </h1>
        {children}
      </div>
    </main>
  );
};
