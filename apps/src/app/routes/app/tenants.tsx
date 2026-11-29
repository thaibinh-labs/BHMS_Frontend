import { useMatch, useParams } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { TenantContractsTab } from '@/features/contracts/components/tenant-contracts-tab';
import { TenantCreate } from '@/features/tenants/components/tenant-create';
import { TenantDetail } from '@/features/tenants/components/tenant-detail';
import { TenantEdit } from '@/features/tenants/components/tenant-edit';
import { TenantLink } from '@/features/tenants/components/tenant-link';
import { TenantList } from '@/features/tenants/components/tenant-list';
import { tenantsHref } from '@/features/tenants/lib/tenant-links';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

/** CatalogGuard has already checked the session, the context and `tenant.read`. */
const TenantsRoute = () => {
  const t = useTranslate();
  const { selection } = usePropertyContext();
  const { tenantId } = useParams();
  const create = useMatch('/app/tenants/new');
  const link = useMatch('/app/tenants/link');
  const edit = useMatch('/app/tenants/:tenantId/edit');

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

  const { propertyId } = selection;

  if (tenantId && !uuidSchema.safeParse(tenantId).success)
    return (
      <PageShell
        title={t('tenants:tenantNotFound')}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
          { label: t('common:dataNotFound') },
        ]}
        actions={[backToListAction(tenantsHref(propertyId), t)]}
      >
        <EmptyState
          title={t('common:dataNotFound')}
          description={t('tenants:theTenantIsInvalidOrOutsideThisProperty')}
        />
      </PageShell>
    );

  // The key drops page state when the Property or the Tenant changes.
  if (create) return <TenantCreate key={propertyId} propertyId={propertyId} />;

  if (link) return <TenantLink key={propertyId} propertyId={propertyId} />;

  if (edit && tenantId)
    return (
      <TenantEdit
        key={`${propertyId}:${tenantId}`}
        propertyId={propertyId}
        id={tenantId}
      />
    );

  return tenantId ? (
    <TenantDetail
      key={`${propertyId}:${tenantId}`}
      propertyId={propertyId}
      id={tenantId}
      contractsTab={(id) => (
        <TenantContractsTab propertyId={propertyId} tenantId={id} />
      )}
    />
  ) : (
    <TenantList key={propertyId} propertyId={propertyId} />
  );
};

export default TenantsRoute;
