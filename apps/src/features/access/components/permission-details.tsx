import { Check, ChevronDown } from 'lucide-react';

import { useTranslate } from '@/lib/i18n/instance';

import type { Capability } from '../api/access-contracts';
import {
  capabilityLabel,
  localCapabilityMetadata,
  moduleLabels,
} from '../lib/access-policy';

export const PermissionDetails = ({
  keys,
  title,
  metadata = localCapabilityMetadata,
}: {
  keys: readonly string[];
  title: string;
  metadata?: readonly Capability[];
}) => {
  const t = useTranslate();

  const metadataFor = (key: string) =>
    metadata.find((item) => item.key === key);

  const labelFor = (key: string) => {
    const item = metadataFor(key);

    return item ? capabilityLabel(item, t) : key;
  };

  const moduleFor = (key: string) => metadataFor(key)?.module ?? 'unknown';

  const modules = [...new Set(keys.map(moduleFor))];

  return (
    <details className="group min-w-0 rounded-control border">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-primary-active">
        <span>
          {title} ({new Set(keys).size})
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 group-open:rotate-180"
        />
      </summary>
      <div
        role="region"
        aria-label={title}
        className="grid gap-4 border-t p-3 sm:grid-cols-2"
      >
        {modules.map((module) => (
          <div key={module} className="min-w-0 space-y-2">
            <h4 className="text-sm font-medium">
              {moduleLabels(t)[module] ?? t('access:unlabelledCapabilities')}
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {keys
                .filter((key) => moduleFor(key) === module)
                .map((key) => (
                  <li
                    key={key}
                    className="flex items-start gap-2 [overflow-wrap:anywhere]"
                  >
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>{labelFor(key)}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {!keys.length && (
          <p className="text-sm text-muted-foreground">
            {t('access:noCapabilities')}
          </p>
        )}
      </div>
    </details>
  );
};
