import { useTranslate } from '@/lib/i18n/instance';

import type {
  AuditIdentityView,
  AuditValueView,
} from '../lib/audit-access-presentation';

const IdentityValue = ({ value }: { value: AuditIdentityView }) => (
  <div className="min-w-0 [overflow-wrap:anywhere]">
    <span>{value.label}</span>
    {value.code && (
      <p className="mt-1 text-xs text-muted-foreground">{value.code}</p>
    )}
  </div>
);

const CapabilityList = ({
  items,
}: {
  items: {
    key: string;
    label: string;
  }[];
}) => {
  const t = useTranslate();

  return items.length ? (
    <ul className="list-disc space-y-1 pl-4 [overflow-wrap:anywhere]">
      {items.map((item, index) => (
        <li key={`${item.key}-${index}`}>{item.label}</li>
      ))}
    </ul>
  ) : (
    <span className="text-muted-foreground">
      {t('audit:noExtraCapabilities')}
    </span>
  );
};

export const AuditChangeValue = ({ value }: { value: AuditValueView }) => {
  const t = useTranslate();

  switch (value.kind) {
    case 'text':
      return (
        <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {value.text}
        </span>
      );
    case 'identity':
      return <IdentityValue value={value.identity} />;
    case 'capabilities':
      return <CapabilityList items={value.items} />;
    case 'staff':
      return (
        <ul className="space-y-2">
          {value.items.map((item, index) => (
            <li key={`${item.id}-${index}`}>
              <IdentityValue value={item} />
            </li>
          ))}
        </ul>
      );
    case 'assignments':
      return (
        <div className="divide-y divide-border">
          {value.items.map((item) => (
            <div
              key={item.property.id}
              className="min-w-0 py-4 first:pt-0 last:pb-0"
            >
              <div className="font-medium">
                <IdentityValue value={item.property} />
              </div>
              <dl className="mt-3 space-y-3">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t('common:role')}
                  </dt>
                  <dd className="mt-1">
                    <IdentityValue value={item.role} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t('common:extraCapabilities')}
                  </dt>
                  <dd className="mt-1">
                    <CapabilityList items={item.grants} />
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      );
  }
};
