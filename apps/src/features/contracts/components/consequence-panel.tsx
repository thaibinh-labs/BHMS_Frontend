import { ArrowRight, TriangleAlert } from 'lucide-react';
import * as React from 'react';

import { StatusBadge, type StatusTone } from '@/components/data-display';
import { useTranslate } from '@/lib/i18n/instance';

export type Consequence =
  | {
      kind: 'change';
      subject: string;
      from: { label: string; tone?: StatusTone };
      to: { label: string; tone?: StatusTone };
      note?: string;
    }
  | { kind: 'note'; text: string; warning?: boolean };

/**
 * "After confirming": each change as before and after, so the consequence is known before
 * the click. Every step dialog of a Contract uses it. The words come from the caller; the
 * panel only lays them out, and it states nothing the server does not do.
 */
export const ConsequencePanel = ({
  items,
}: {
  items: readonly Consequence[];
}) => {
  const t = useTranslate();

  return (
    <section
      aria-label={t('contracts:afterConfirming')}
      className="space-y-2 rounded-card border bg-muted/40 p-3 text-body"
    >
      <h3 className="font-medium">{t('contracts:afterConfirming')}</h3>
      <ul className="space-y-2">
        {items.map((item, index) =>
          item.kind === 'change' ? (
            <li key={index} className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span>{item.subject}</span>
                <StatusBadge
                  label={item.from.label}
                  tone={item.from.tone ?? 'secondary'}
                />
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span className="sr-only">{t('contracts:becomes')}</span>
                <StatusBadge
                  label={item.to.label}
                  tone={item.to.tone ?? 'secondary'}
                />
              </div>
              {item.note && (
                <p className="text-metadata text-muted-foreground">
                  {item.note}
                </p>
              )}
            </li>
          ) : (
            <li
              key={index}
              className={
                item.warning
                  ? 'flex items-start gap-2 text-warning'
                  : 'text-muted-foreground'
              }
            >
              {item.warning && (
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
              )}
              <span>{item.text}</span>
            </li>
          ),
        )}
      </ul>
    </section>
  );
};
