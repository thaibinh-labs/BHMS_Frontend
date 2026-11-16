import { PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { TenantList } from '@/features/tenants/components/tenant-list';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

/** CatalogGuard has already checked the session, the context and `tenant.read`. */
const TenantsRoute = () => {
  const t = useTranslate();
  const { selection } = usePropertyContext();

  // Tenant routes exist only under a Property; the all-Properties scope has none.
  if (selection.kind !== 'property')
    return (
      <PageShell
        title={t('tenants:tenants')}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t('tenants:tenants') },
        ]}
      >
        <EmptyState
          title={t('tenants:chooseAProperty')}
          description={t('tenants:chooseAPropertyToWorkWithTenants')}
        />
      </PageShell>
    );

  return (
    <TenantList key={selection.propertyId} propertyId={selection.propertyId} />
  );
};

export default TenantsRoute;
