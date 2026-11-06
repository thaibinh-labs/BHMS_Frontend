import { UnavailableState } from '@/components/states';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

export const AuditUnavailable = () => {
  const t = useTranslate();
  const { property } = usePropertyContext();

  return (
    <>
      <p
        aria-label={t('audit:auditScope')}
        className="text-sm text-muted-foreground"
      >
        {property
          ? `${property.code} · ${property.name}`
          : t('common:systemAdministration')}
      </p>
      <UnavailableState
        title={t('audit:auditLogUnavailable')}
        description={t(
          'audit:activityHistoryLookupIsNotSupportedYetChangesAreStill',
        )}
      />
    </>
  );
};
