import { PageShell } from '@/components/layouts';
import { useTranslate } from '@/lib/i18n/instance';

export const TenantList = () => {
  const t = useTranslate();

  return (
    <PageShell
      title={t('tenants:tenants')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants') },
      ]}
    />
  );
};
