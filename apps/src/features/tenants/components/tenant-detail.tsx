import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { StatusBadge } from '@/components/data-display';
import {
  EntitySummary,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import {
  documentTypeLabel,
  genderLabel,
  tenantStatusLabel,
  tenantStatusTone,
} from '../lib/tenant-labels';
import { tenantsHref } from '../lib/tenant-links';

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Card className="min-w-0 p-card">
    <PageSection title={title}>
      <dl className="divide-y border-t pt-form">{children}</dl>
    </PageSection>
  </Card>
);

/** Profile only: Contract roles and Occupancy sections don't exist yet. */
export const TenantDetail = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const context = usePropertyContext();

  const query = useQuery({
    queryKey: tenantKeys.tenant(actor, propertyId, id),
    queryFn: ({ signal }) => tenantsApi.detail(propertyId, id, signal),
    enabled: context.can('tenant.read'),
  });
  const tenant = query.isError ? undefined : query.data;

  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });

  // An absent key is not visible to this user, so the row is left out; null is "not provided".
  const fact = (label: string, value: string | null | undefined) =>
    value === undefined ? null : (
      <div className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="min-w-0 whitespace-pre-line text-sm font-medium [overflow-wrap:anywhere]">
          {value ?? (
            <span className="font-normal text-muted-foreground">
              {t('tenants:notProvided')}
            </span>
          )}
        </dd>
      </div>
    );

  const contact = tenant?.emergencyContact;
  const document = tenant?.identityDocument;
  const showsSensitive =
    tenant &&
    (tenant.dateOfBirth !== undefined ||
      tenant.permanentAddress !== undefined ||
      document !== undefined);

  return (
    <PageShell
      title={tenant?.fullName ?? t('tenants:tenantDetails')}
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
        { label: tenant?.fullName ?? t('tenants:tenantDetails') },
      ]}
      actions={[backToListAction(tenantsHref(propertyId), t)]}
    >
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {tenant && (
        <div className="space-y-section">
          <EntitySummary
            status={
              <StatusBadge
                label={tenantStatusLabel(tenant.status, t)}
                tone={tenantStatusTone(tenant.status)}
              />
            }
          />
          <Section title={t('tenants:basicInformation')}>
            {fact(t('tenants:fullName'), tenant.fullName)}
            {fact(t('tenants:phone'), tenant.phone)}
            {fact(t('tenants:email'), tenant.email)}
            {fact(
              t('tenants:gender'),
              tenant.gender && genderLabel(tenant.gender, t),
            )}
            {fact(t('tenants:occupation'), tenant.occupation)}
            {fact(t('tenants:workplaceOrSchool'), tenant.workplaceOrSchool)}
            {fact(t('tenants:note'), tenant.note)}
          </Section>
          {contact !== undefined && (
            <Section title={t('tenants:emergencyContact')}>
              {contact === null ? (
                fact(t('tenants:emergencyContact'), null)
              ) : (
                <>
                  {fact(t('tenants:contactName'), contact.name)}
                  {fact(t('tenants:relationship'), contact.relationship)}
                  {fact(t('tenants:contactPhone'), contact.phone)}
                  {fact(t('tenants:contactEmail'), contact.email)}
                </>
              )}
            </Section>
          )}
          {showsSensitive && (
            <Section title={t('tenants:identityAndPersonalDetails')}>
              {fact(
                t('tenants:dateOfBirth'),
                tenant.dateOfBirth && date(tenant.dateOfBirth),
              )}
              {fact(t('tenants:permanentAddress'), tenant.permanentAddress)}
              {document === null && fact(t('tenants:documentType'), null)}
              {document && (
                <>
                  {fact(
                    t('tenants:documentType'),
                    documentTypeLabel(document.type, t),
                  )}
                  {fact(t('tenants:documentNumber'), document.number)}
                  {fact(
                    t('tenants:issueDate'),
                    document.issueDate && date(document.issueDate),
                  )}
                  {fact(t('tenants:issuePlace'), document.issuePlace)}
                </>
              )}
            </Section>
          )}
        </div>
      )}
    </PageShell>
  );
};
