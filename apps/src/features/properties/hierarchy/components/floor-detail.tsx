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
import { floorsApi } from '@/features/properties/api/floor-queries';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { FloorDialog } from '@/features/properties/hierarchy/components/floor-form';
import {
  buildingHref,
  propertyHref,
} from '@/features/properties/navigation/property-links';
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

export const FloorDetail = ({
  propertyId,
  buildingId,
  id,
}: {
  propertyId: string;
  buildingId: string;
  id: string;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();

  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);

  const parent = useQuery({
    queryKey: propertyKeys.building(actor, propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: context.can('property.read'),
  });
  const query = useQuery({
    queryKey: propertyKeys.floor(actor, propertyId, buildingId, id),
    queryFn: ({ signal }) =>
      floorsApi.detail(propertyId, buildingId, id, signal),
    enabled:
      context.can('property.read') && Boolean(parent.data) && !parent.isError,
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
      notifyApiError(error, { actorId: actor?.id, resource: `floor:${id}` }, t);
    } finally {
      setOpening(false);
    }
  };

  const back = hierarchyParentReturnHref(
    location.search,
    buildingHref(propertyId, buildingId),
    propertyId,
  );

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={item ? `${item.code} · ${item.name}` : t('common:floorDetails')}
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
        {
          label: parent.data?.name ?? t('common:building'),
          href: buildingHref(propertyId, buildingId),
        },
        { label: item?.name ?? t('common:floor') },
      ]}
      actions={[
        backToListAction(back, t),
        ...(item &&
        !query.isError &&
        !parent.isError &&
        context.can('property.manage')
          ? [
              {
                id: 'edit-floor',
                kind: 'command' as const,
                label: t('properties:editFloor'),
                shortLabel: t('common:edit'),
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active' ||
                  parent.data?.status !== 'active'
                    ? t('properties:thePropertyAndBuildingMustBeActive')
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'floor-lifecycle',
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
                    ? t('common:deactivateFloor')
                    : t('common:reactivateFloor'),
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  (context.property?.status !== 'active' ||
                    parent.data?.status !== 'active')
                    ? t('properties:activateThePropertyAndBuildingFirst')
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
                  'Floor',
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
        error={context.error ?? parent.error ?? query.error}
        retry={() =>
          void Promise.all([
            context.revalidate(),
            parent.refetch(),
            query.refetch(),
          ]).catch(() => undefined)
        }
      />
      {item && (
        <div className="space-y-section">
          <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
            <HierarchyDetailSection title={t('properties:floorInformation')}>
              <dl className="divide-y">
                <HierarchyFact label={t('properties:floorName')}>
                  {item.name}
                </HierarchyFact>
                <HierarchyFact label={t('properties:floorCode')}>
                  {item.code}
                </HierarchyFact>
                <HierarchyFact label={t('common:status')}>
                  <PropertyStatus status={item.status} />
                </HierarchyFact>
              </dl>
              {!query.isError && (
                <ScopeWorkspaceLinks
                  scope={{ kind: 'floor', propertyId, buildingId, floorId: id }}
                />
              )}
            </HierarchyDetailSection>
            <HierarchyDetailSection title={t('properties:structure')}>
              <dl className="divide-y">
                <HierarchyFact label={t('common:property')}>
                  <Link
                    className={`inline-flex min-h-11 max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                    to={propertyHref(propertyId)}
                  >
                    {context.property?.name}
                  </Link>
                </HierarchyFact>
                <HierarchyFact label={t('common:building')}>
                  <Link
                    className={`inline-flex min-h-11 max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                    to={buildingHref(propertyId, buildingId)}
                  >
                    {parent.data?.code} · {parent.data?.name}
                  </Link>
                </HierarchyFact>
                <HierarchyFact label={t('common:displayOrder')}>
                  {item.displayOrder ?? t('properties:notConfigured')}
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
          </div>

          {mode && (
            <FloorDialog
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
