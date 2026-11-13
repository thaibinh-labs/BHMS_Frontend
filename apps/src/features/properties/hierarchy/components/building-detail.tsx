import { useQuery } from '@tanstack/react-query';
import { CirclePause, CirclePlay, History, Pencil } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { notifyApiError } from '@/components/ui/notifications';
import { auditEntry } from '@/config/audit-entry';
import { buildingsApi } from '@/features/properties/api/building-queries';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { BuildingDialog } from '@/features/properties/hierarchy/components/building-form';
import { FloorList } from '@/features/properties/hierarchy/components/floor-list';
import { propertyHref } from '@/features/properties/navigation/property-links';
import { hierarchyParentReturnHref } from '@/features/properties/navigation/property-return';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { ScopeWorkspaceLinks } from '@/features/properties/shared/components/scope-workspace-links';
import { createApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const BuildingDetail = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();

  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);

  const query = useQuery({
    queryKey: propertyKeys.building(actor, propertyId, id),
    queryFn: ({ signal }) => buildingsApi.detail(propertyId, id, signal),
    enabled: context.can('property.read'),
  });

  const item = query.data;

  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    setOpening(true);
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    try {
      const { access } = await context.revalidateAuthority({
        errorScope: 'caller',
      });

      if (!access?.effectiveCapabilities.includes('property.manage'))
        throw createApiError('forbidden', { status: 403 });
      await query.refetch({ throwOnError: true });
      setMode(next);
    } catch (error) {
      notifyApiError(
        error,
        { actorId: actor?.id, resource: `building:${id}` },
        t,
      );
    } finally {
      setOpening(false);
    }
  };

  const back = hierarchyParentReturnHref(
    location.search,
    propertyHref(propertyId),
    propertyId,
  );

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={item ? `${item.code} · ${item.name}` : t('common:buildingDetails')}
      contentWidth="wide"
      headingPresentation="compact"
      headingAccessory={item && <PropertyStatus status={item.status} />}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms'), href: '/app/properties' },
        {
          label: context.property?.name ?? t('common:property'),
          href: propertyHref(propertyId),
        },
        { label: item?.name ?? t('common:building') },
      ]}
      actions={[
        backToListAction(back, t),
        ...(item && !query.isError && context.can('property.manage')
          ? [
              {
                id: 'edit-building',
                kind: 'command' as const,
                label: t('properties:editBuilding'),
                shortLabel: t('common:edit'),
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active'
                    ? t('properties:thePropertyMustBeActive')
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'building-lifecycle',
                shortLabel:
                  item.status === 'inactive'
                    ? t('common:reactivate')
                    : t('common:inactive'),
                icon:
                  item.status === 'inactive' ? (
                    <CirclePlay aria-hidden="true" />
                  ) : (
                    <CirclePause aria-hidden="true" />
                  ),
                tone:
                  item.status === 'inactive'
                    ? ('success' as const)
                    : ('destructive' as const),
                kind: 'command' as const,
                label:
                  item.status === 'active'
                    ? t('common:deactivateBuilding')
                    : t('common:reactivateBuilding'),
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  context.property?.status !== 'active'
                    ? t('properties:activateThePropertyFirst')
                    : undefined,
                onSelect: () => void open('lifecycle'),
              },
            ]
          : []),
        ...(item && !query.isError && context.can('audit.read')
          ? [
              {
                id: 'audit-history',
                kind: 'link' as const,
                label: t('common:activityHistory'),
                shortLabel: t('common:history'),
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  propertyId,
                  'Building',
                  id,
                  location.pathname + location.search,
                ),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={!item && (query.isPending || context.status === 'loading')}
        error={context.error ?? query.error}
        retry={() =>
          void Promise.all([context.revalidate(), query.refetch()]).catch(
            () => undefined,
          )
        }
      />
      {item && (
        <div className="space-y-section">
          <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
            <HierarchyDetailSection title={t('properties:buildingInformation')}>
              <dl className="divide-y">
                <HierarchyFact label={t('properties:buildingName')}>
                  {item.name}
                </HierarchyFact>
                <HierarchyFact label={t('properties:buildingCode')}>
                  {item.code}
                </HierarchyFact>
              </dl>
              {!query.isError && (
                <ScopeWorkspaceLinks
                  scope={{ kind: 'building', propertyId, buildingId: id }}
                />
              )}
            </HierarchyDetailSection>
            <HierarchyDetailSection title={t('properties:overview')}>
              <dl className="divide-y">
                <HierarchyFact label={t('common:status')}>
                  <PropertyStatus status={item.status} />
                </HierarchyFact>
                <HierarchyFact label={t('common:property')}>
                  <Link
                    className={`inline-flex min-h-11 max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                    to={back}
                  >
                    {context.property?.name}
                  </Link>
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
          </div>

          <FloorList building={item} readFailed={query.isError} />
          {mode && (
            <BuildingDialog
              initial={item}
              mode={mode}
              close={() => setMode(null)}
              restoreFocus={() => {
                const target = opener.current?.isConnected
                  ? opener.current
                  : document.querySelector<HTMLElement>('main button');
                target?.focus();
              }}
            />
          )}
        </div>
      )}
    </PageShell>
  );
};
