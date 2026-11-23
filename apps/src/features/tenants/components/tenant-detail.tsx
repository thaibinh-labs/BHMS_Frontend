import { useQuery } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Link2Off,
  Pencil,
  UserCheck,
  UserX,
} from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import {
  EntitySummary,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { InlineActionButton } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { notify } from '@/components/ui/notifications';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import { businessToday } from '../api/tenant-contracts';
import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import {
  documentTypeLabel,
  genderLabel,
  tenantStatusLabel,
  tenantStatusTone,
} from '../lib/tenant-labels';
import { tenantEditHref, tenantsHref } from '../lib/tenant-links';

import { TenantAttachments } from './tenant-attachments';
import {
  TenantContractsTab,
  TenantStaysTab,
  useTenantContracts,
} from './tenant-contract-sections';
import { TenantStatusDialog } from './tenant-status-dialog';
import { TenantUnlinkDialog } from './tenant-unlink-dialog';

/** Vietnamese names end with the given name, so the last two words make the initials. */
export const tenantInitials = (fullName: string) =>
  fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('vi-VN');

/** Whole years between a `YYYY-MM-DD` birth date and today in Asia/Ho_Chi_Minh. */
export const ageOn = (dateOfBirth: string, today = businessToday()) => {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));

  return today.slice(5) < dateOfBirth.slice(5) ? years - 1 : years;
};

const Section = ({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <Card className={cn('min-w-0 p-card', className)}>
    <PageSection title={title}>
      <div className="border-t pt-form">{children}</div>
    </PageSection>
  </Card>
);

const CopyButton = ({ value, label }: { value: string; label: string }) => {
  const t = useTranslate();
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const name = t('tenants:copyValue', { v0: label.toLocaleLowerCase('vi-VN') });

  return (
    <InlineActionButton
      label={name}
      // Sized to the text line, so a row with a copy button is no taller than one without.
      className="-my-0.5 size-7"
      tooltip={copied ? t('tenants:copied') : t('tenants:copy')}
      onClick={() =>
        void navigator.clipboard
          .writeText(value)
          .then(() => {
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
          })
          .catch(() =>
            notify({
              type: 'error',
              title: t('tenants:couldNotCopy'),
              resource: 'tenants:copy',
            }),
          )
      }
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4 text-success" />
      ) : (
        <Copy aria-hidden="true" className="size-4" />
      )}
    </InlineActionButton>
  );
};

/** The tab is a view choice, not a permission; the Contract tabs need contract.read. */
const tenantTabs = ['ho-so', 'hop-dong', 'lich-su-o'] as const;
type TenantTab = (typeof tenantTabs)[number];

/**
 * The profile, the Contracts the Tenant belongs to and the stays, as tabs on the URL.
 * The Contract tabs load apart from the profile, so one failing shows its own retry.
 */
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
  const [params, setParams] = useSearchParams();
  const [showNumber, setShowNumber] = React.useState(false);
  const [unlinking, setUnlinking] = React.useState(false);
  const [changingStatus, setChangingStatus] = React.useState<
    'deactivate' | 'reactivate'
  >();

  const query = useQuery({
    queryKey: tenantKeys.tenant(actor, propertyId, id),
    queryFn: ({ signal }) => tenantsApi.detail(propertyId, id, signal),
    enabled: context.can('tenant.read'),
  });
  const tenant = query.isError ? undefined : query.data;
  const contracts = useTenantContracts(propertyId, id);
  const offered = tenantTabs.filter(
    (value) => value === 'ho-so' || contracts.enabled,
  );
  const requested = params.get('tab');
  const tab: TenantTab =
    offered.find((value) => value === requested) ?? 'ho-so';
  const selectTab = (next: string) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === 'ho-so') copy.delete('tab');
        else copy.set('tab', next);

        return copy;
      },
      { replace: true },
    );
  const living = contracts.stays.data?.find((stay) => stay.status === 'active');
  const owner = Boolean(actor?.hasGlobalPropertyAccess);
  // A shared profile is the Owner's to change; the server decides.
  const canEdit =
    Boolean(tenant) &&
    context.can('tenant.manage') &&
    (owner || !tenant?.shared);
  // Files are identity documents, so writing them also needs sensitive read.
  const canWriteFiles = canEdit && context.can('tenant.sensitive.read');

  const date = (value: string, timeZone = 'UTC') =>
    formatDateTime(
      value.length === 10 ? `${value}T00:00:00Z` : value,
      language,
      {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone,
      },
    );

  const missing = (
    <span className="font-normal text-muted-foreground">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{t('tenants:notProvided')}</span>
    </span>
  );

  // An absent key is not visible to this user, so the fact is left out; null is "not provided".
  const fact = (
    label: string,
    value: React.ReactNode | null | undefined,
    { wide = false, copy }: { wide?: boolean; copy?: string | null } = {},
  ) =>
    value === undefined ? null : (
      <div className={cn('min-w-0 space-y-1', wide && 'sm:col-span-2')}>
        <dt className="text-metadata text-muted-foreground">{label}</dt>
        <dd className="flex min-w-0 items-center gap-1 whitespace-pre-line text-body font-medium [overflow-wrap:anywhere]">
          <span className="min-w-0">{value ?? missing}</span>
          {copy && <CopyButton value={copy} label={label} />}
        </dd>
      </div>
    );
  const facts = (children: React.ReactNode) => (
    <dl className="grid gap-x-form gap-y-3 sm:grid-cols-2">{children}</dl>
  );
  const link = (href: string, text: string) => (
    <a className="text-primary underline-offset-4 hover:underline" href={href}>
      {text}
    </a>
  );

  const contact = tenant?.emergencyContact;
  const document = tenant?.identityDocument;
  const personal =
    tenant &&
    [
      tenant.gender,
      tenant.dateOfBirth,
      tenant.occupation,
      tenant.workplaceOrSchool,
      tenant.permanentAddress,
    ].some((value) => value !== undefined);
  const contactFact = (
    label: string,
    value: string | null | undefined,
    scheme: 'tel' | 'mailto',
  ) => fact(label, value && link(`${scheme}:${value}`, value), { copy: value });

  return (
    <PageShell
      title={tenant?.fullName ?? t('tenants:tenantDetails')}
      headingPresentation="hidden"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
        { label: tenant?.fullName ?? t('tenants:tenantDetails') },
      ]}
      actions={[
        backToListAction(tenantsHref(propertyId), t),
        ...(tenant && context.can('tenant.manage')
          ? [
              {
                id: 'edit',
                kind: 'link' as const,
                label: t('tenants:editTenant'),
                shortLabel: t('common:edit'),
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                to: tenantEditHref(propertyId, id),
                // A shared profile is the Owner's to change; say why instead of hiding the action.
                disabledReason: canEdit
                  ? undefined
                  : t('tenants:sharedProfileOwnerOnly'),
              },
            ]
          : []),
        ...(tenant && canEdit
          ? [
              tenant.status === 'active'
                ? {
                    id: 'deactivate',
                    kind: 'command' as const,
                    label: t('tenants:deactivateTenant'),
                    shortLabel: t('tenants:deactivateTenant'),
                    icon: <UserX aria-hidden="true" />,
                    tone: 'destructive' as const,
                    onSelect: () => setChangingStatus('deactivate'),
                  }
                : {
                    id: 'reactivate',
                    kind: 'command' as const,
                    label: t('tenants:reactivateTenant'),
                    shortLabel: t('tenants:reactivateTenant'),
                    icon: <UserCheck aria-hidden="true" />,
                    onSelect: () => setChangingStatus('reactivate'),
                  },
            ]
          : []),
        ...(tenant && context.can('tenant.manage')
          ? [
              {
                id: 'end-link',
                kind: 'command' as const,
                label: t('tenants:endLink'),
                shortLabel: t('tenants:endLink'),
                icon: <Link2Off aria-hidden="true" />,
                tone: 'destructive' as const,
                onSelect: () => setUnlinking(true),
              },
            ]
          : []),
      ]}
    >
      {tenant && changingStatus && (
        <TenantStatusDialog
          propertyId={propertyId}
          tenantId={tenant.id}
          version={tenant.version}
          mode={changingStatus}
          onSeeContracts={() => selectTab('hop-dong')}
          close={() => setChangingStatus(undefined)}
          reload={() => void query.refetch()}
        />
      )}
      {tenant && unlinking && (
        <TenantUnlinkDialog
          propertyId={propertyId}
          tenantId={tenant.id}
          version={tenant.version}
          close={() => setUnlinking(false)}
          reload={() => void query.refetch()}
        />
      )}
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {tenant && (
        <div className="space-y-section">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar size="lg" aria-hidden="true">
              <AvatarFallback className="text-body">
                {tenantInitials(tenant.fullName)}
              </AvatarFallback>
            </Avatar>
            <EntitySummary
              name={tenant.fullName}
              status={
                <>
                  <StatusBadge
                    label={tenantStatusLabel(tenant.status, t)}
                    tone={tenantStatusTone(tenant.status)}
                  />
                  {tenant.shared && (
                    <TooltipProvider delayDuration={250}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="rounded-sm">
                            <StatusBadge
                              label={t('tenants:sharedProfileTitle')}
                              tone="outline"
                            />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {t('tenants:sharedProfileTooltip')}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </>
              }
              metadata={[
                t('tenants:createdOnValueAtValue', {
                  v0: date(tenant.createdAt, 'Asia/Ho_Chi_Minh'),
                  v1: context.property?.name ?? '',
                }),
                living &&
                  t('tenants:livingInRoomValue', {
                    v0: living.roomCode,
                    v1: living.contractCode,
                  }),
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          </div>

          <Tabs value={tab} onValueChange={selectTab}>
            <TabsList aria-label={t('tenants:tenantSections')}>
              <TabsTrigger value="ho-so">{t('tenants:profileTab')}</TabsTrigger>
              {contracts.enabled && (
                <>
                  <TabsTrigger value="hop-dong" className="gap-2">
                    {t('tenants:contractsTab')}
                    {contracts.roles.data && (
                      <Badge variant="secondary">
                        {contracts.roles.data.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="lich-su-o" className="gap-2">
                    {t('tenants:stayHistory')}
                    {contracts.stays.data && (
                      <Badge variant="secondary">
                        {contracts.stays.data.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                </>
              )}
            </TabsList>

            <TabsContent value="ho-so">
              <div className="grid min-w-0 items-start gap-section lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
                <aside className="min-w-0 space-y-section lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
                  <Section title={t('tenants:contact')}>
                    <dl className="grid gap-y-3">
                      {contactFact(t('tenants:phone'), tenant.phone, 'tel')}
                      {contactFact(t('tenants:email'), tenant.email, 'mailto')}
                    </dl>
                  </Section>
                  <Section title={t('tenants:emergencyContact')}>
                    {contact ? (
                      <dl className="grid gap-y-3">
                        {fact(
                          t('tenants:contactName'),
                          contact.relationship
                            ? `${contact.name} · ${contact.relationship}`
                            : contact.name,
                        )}
                        {contactFact(
                          t('tenants:contactPhone'),
                          contact.phone,
                          'tel',
                        )}
                        {contactFact(
                          t('tenants:contactEmail'),
                          contact.email,
                          'mailto',
                        )}
                      </dl>
                    ) : (
                      <p className="text-body text-muted-foreground">
                        {t('tenants:notProvided')}
                      </p>
                    )}
                  </Section>
                </aside>

                <div className="min-w-0 space-y-section">
                  {personal && (
                    <Section title={t('tenants:personalDetails')}>
                      {facts(
                        <>
                          {fact(
                            t('tenants:gender'),
                            tenant.gender && genderLabel(tenant.gender, t),
                          )}
                          {fact(
                            t('tenants:dateOfBirth'),
                            tenant.dateOfBirth &&
                              t('tenants:dateWithAgeValueValue', {
                                v0: date(tenant.dateOfBirth),
                                v1: ageOn(tenant.dateOfBirth),
                              }),
                          )}
                          {fact(t('tenants:occupation'), tenant.occupation)}
                          {fact(
                            t('tenants:workplaceOrSchool'),
                            tenant.workplaceOrSchool,
                          )}
                          {fact(
                            t('tenants:permanentAddress'),
                            tenant.permanentAddress,
                            { wide: true },
                          )}
                        </>,
                      )}
                    </Section>
                  )}
                  {document !== undefined && (
                    <Section title={t('tenants:identityDocument')}>
                      {document ? (
                        facts(
                          <>
                            {fact(
                              t('tenants:documentType'),
                              documentTypeLabel(document.type, t),
                            )}
                            {fact(
                              t('tenants:documentNumber'),
                              <span className="inline-flex items-center gap-1">
                                <span className="tabular-nums">
                                  {showNumber
                                    ? document.number
                                    : `•••• ${document.number.slice(-4)}`}
                                </span>
                                <InlineActionButton
                                  className="-my-0.5 size-7"
                                  aria-pressed={showNumber}
                                  label={
                                    showNumber
                                      ? t('tenants:hideDocumentNumber')
                                      : t('tenants:showDocumentNumber')
                                  }
                                  tooltip={
                                    showNumber
                                      ? t('common:hide')
                                      : t('common:show')
                                  }
                                  onClick={() =>
                                    setShowNumber((shown) => !shown)
                                  }
                                >
                                  {showNumber ? (
                                    <EyeOff
                                      aria-hidden="true"
                                      className="size-4"
                                    />
                                  ) : (
                                    <Eye
                                      aria-hidden="true"
                                      className="size-4"
                                    />
                                  )}
                                </InlineActionButton>
                              </span>,
                            )}
                            {fact(
                              t('tenants:issueDate'),
                              document.issueDate && date(document.issueDate),
                            )}
                            {fact(t('tenants:issuePlace'), document.issuePlace)}
                          </>,
                        )
                      ) : (
                        <p className="text-body text-muted-foreground">
                          {t('tenants:notProvided')}
                        </p>
                      )}
                    </Section>
                  )}
                  {tenant.attachments !== undefined && document && (
                    <Section title={t('tenants:attachmentsTitle')}>
                      <TenantAttachments
                        propertyId={propertyId}
                        tenant={tenant}
                        canWrite={canWriteFiles}
                        onReload={() => void query.refetch()}
                      />
                    </Section>
                  )}
                  {tenant.note !== undefined && (
                    <Section title={t('tenants:note')}>
                      <p
                        className={cn(
                          'whitespace-pre-line text-body [overflow-wrap:anywhere]',
                          !tenant.note && 'text-muted-foreground',
                        )}
                      >
                        {tenant.note ?? t('tenants:notProvided')}
                      </p>
                    </Section>
                  )}
                </div>
              </div>
            </TabsContent>
            {contracts.enabled && (
              <>
                <TabsContent value="hop-dong">
                  <TenantContractsTab
                    propertyId={propertyId}
                    tenantId={tenant.id}
                  />
                </TabsContent>
                <TabsContent value="lich-su-o">
                  <TenantStaysTab
                    propertyId={propertyId}
                    tenantId={tenant.id}
                  />
                </TabsContent>
              </>
            )}
          </Tabs>
        </div>
      )}
    </PageShell>
  );
};
