import { ArrowRight, Info } from 'lucide-react';
import * as React from 'react';

import { StatusBadge, type StatusTone } from '@/components/data-display';
import { useTranslate } from '@/lib/i18n/instance';

export type Change = {
  subject: string;
  from: string;
  to: { label: string; tone?: StatusTone };
};

/**
 * What a step does to the business, as one neutral note: each change as before and after,
 * what stays as it is, and what to know before confirming. Only the status badges carry a
 * colour. Every step dialog of a Contract uses it; the words come from the caller, which
 * states nothing the server does not do.
 */
export const ImpactNote = ({
  changes,
  unchanged = [],
  notices = [],
}: {
  changes: readonly Change[];
  unchanged?: readonly string[];
  notices?: readonly string[];
}) => {
  const t = useTranslate();
  const section = 'space-y-1.5 border-t pt-3 first:border-t-0 first:pt-0';
  const heading = 'text-metadata font-medium text-muted-foreground';

  return (
    <section
      aria-label={t('contracts:afterConfirming')}
      className="space-y-3 rounded-card border bg-muted/40 p-3 text-body"
    >
      <div className={section}>
        <h3 className={heading}>{t('contracts:afterConfirming')}</h3>
        <ul className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5">
          {changes.map((change) => (
            <li key={change.subject} className="contents">
              <span className="text-muted-foreground">{change.subject}</span>
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge label={change.from} />
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span className="sr-only">{t('contracts:becomes')}</span>
                <StatusBadge
                  label={change.to.label}
                  tone={change.to.tone ?? 'secondary'}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {unchanged.length > 0 && (
        <div className={section}>
          <h3 className={heading}>{t('contracts:whatStays')}</h3>
          <ul className="space-y-0.5">
            {unchanged.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      )}

      {notices.length > 0 && (
        <ul className={section}>
          {notices.map((text) => (
            <li key={text} className="flex items-start gap-2">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
