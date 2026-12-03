import { useQueryClient } from '@tanstack/react-query';
import {
  CirclePause,
  CirclePlay,
  History,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { notifyApiError } from '@/components/ui/notifications';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { auditEntry } from '@/config/audit-entry';
import { getProperty } from '@/features/properties/api/properties';
import type { Property } from '@/features/properties/api/property-contracts';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { PropertyDialog } from '@/features/properties/property/components/property-form';
import { RoomWorkspace } from '@/features/properties/rooms/components/room-workspace';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { PropertyStructureWorkspace } from '@/features/properties/structure/components/property-structure-workspace';
import { createApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { parseRoomPreview } from '@/lib/property-workspace-search';
import { useSession } from '@/lib/session/session-provider';

import { canCreateProperty } from '../../access-reads';

export const PropertyDetail = ({ id }: { id: string }) => {
  const t = useTranslate();
  const context = usePropertyContext();

  const client = useQueryClient();

  const { actor } = useSession();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const tab = params.get('tab') ?? 'rooms';
  const preview = parseRoomPreview(params);
  const back = propertyReturnHref(location.search);
  const directoryBack =
    new URL(back, 'https://bhms.local').pathname === '/app/properties'
      ? back
      : '/app/properties';

  const [snapshot, setSnapshot] = React.useState<Property | null>(
    context.property,
  );
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);

  React.useEffect(() => {
    if (context.property?.id === id) setSnapshot(context.property);
  }, [context.property, id]);

  const ready = context.status === 'ready' && context.property?.id === id;

  const retry = async () => {
    await client.fetchQuery({
      queryKey: propertyKeys.property(actor, id),
      queryFn: ({ signal }) => getProperty(id, signal),
      staleTime: 0,
    });
    await context.revalidate();
  };

  const lifecycle = Boolean(ready && canCreateProperty(actor));

  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setOpening(true);

    try {
      const { actor: current, access } = await context.revalidateAuthority({
        errorScope: 'caller',
      });
      const allowed =
        next === 'edit'
          ? access?.effectiveCapabilities.includes('property.manage')
          : canCreateProperty(current);

      if (allowed) {
        const current = await client.fetchQuery({
          queryKey: propertyKeys.property(actor, id),
          queryFn: ({ signal }) => getProperty(id, signal),
          staleTime: 0,
        });
        setSnapshot(current);
        setMode(next);
      } else throw createApiError('forbidden', { status: 403 });
    } catch (error) {
      notifyApiError(
        error,
        { actorId: actor?.id, resource: `property:${id}` },
        t,
      );
    } finally {
      setOpening(false);
    }
  };

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={
        snapshot
          ? `${snapshot.code} · ${snapshot.name}`
          : t('common:propertyDetails')
      }
      headingPresentation="compact"
      headingAccessory={snapshot && <PropertyStatus status={snapshot.status} />}
      contentWidth={tab === 'structure' ? 'fluid' : 'wide'}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        {
          label: t('common:propertiesAndRooms'),
          href: directoryBack,
        },
        { label: snapshot?.name ?? t('common:propertyDetails') },
      ]}
      actions={[
        backToListAction(propertyReturnHref(location.search), t),
        ...(context.can('property.manage')
          ? [
              {
                id: 'edit-property',
                kind: 'command' as const,
                label: t('properties:editProperty'),
                shortLabel: t('common:edit'),
                icon: <Pencil aria-hidden="true" />,
                priority: 'secondary' as const,
                pending: opening,
                onSelect: () => void open('edit'),
              },
            ]
          : []),
        ...(snapshot && context.can('access.users.manage')
          ? [
              {
                id: 'manage-property-access',
                kind: 'link' as const,
                label: t('properties:managePropertyAccess'),
                shortLabel: t('properties:manageAccess'),
                icon: <ShieldCheck className="size-4" aria-hidden="true" />,
                to: `/app/users?${new URLSearchParams({ scope: 'all', property: id })}`,
              },
            ]
          : []),
        ...(lifecycle
          ? [
              {
                id: 'property-lifecycle',
                shortLabel:
                  snapshot?.status === 'inactive'
                    ? t('common:reactivate')
                    : t('common:inactive'),
                icon:
                  snapshot?.status === 'inactive' ? (
                    <CirclePlay aria-hidden="true" />
                  ) : (
                    <CirclePause aria-hidden="true" />
                  ),
                tone:
                  snapshot?.status === 'inactive'
                    ? ('success' as const)
                    : ('destructive' as const),
                kind: 'command' as const,
                label:
                  snapshot?.status === 'inactive'
                    ? t('common:reactivateProperty')
                    : t('common:deactivateProperty'),
                onSelect: () => void open('lifecycle'),
                pending: opening,
              },
            ]
          : []),
        ...(ready && context.can('audit.read')
          ? [
              {
                id: 'audit-history',
                kind: 'link' as const,
                label: t('common:activityHistory'),
                shortLabel: t('common:history'),
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  id,
                  undefined,
                  undefined,
                  location.pathname + location.search,
                ),
              },
            ]
          : []),
      ]}
    >
      {!snapshot ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void retry().catch(() => undefined)}
        />
      ) : (
        <div className="space-y-section">
          {context.error && (
            <QueryState
              pending={false}
              error={context.error}
              retry={() => void retry().catch(() => undefined)}
            />
          )}
          <Tabs
            value={tab}
            onValueChange={(next) =>
              setParams((current) => {
                const updated = new URLSearchParams(current);
                updated.set('tab', next);
                updated.delete('roomPreviewId');

                return updated;
              })
            }
          >
            {preview.present && !preview.valid && tab !== 'rooms' && (
              <div
                role="alert"
                className="space-y-2 rounded-card border p-card"
              >
                <p>
                  {t(
                    'properties:theRoomPreviewStatusIsInvalidForTheCurrentTab',
                  )}
                </p>
                <Button
                  action="clearFilters"
                  variant="secondary"
                  onClick={() =>
                    setParams(
                      (current) => {
                        const next = new URLSearchParams(current);
                        next.delete('roomPreviewId');

                        return next;
                      },
                      { replace: true },
                    )
                  }
                >
                  {t('properties:clearPreviewStatus')}
                </Button>
              </div>
            )}
            <TabsList aria-label={t('properties:roomView')}>
              <TabsTrigger value="rooms">
                {t('properties:allRooms')}
              </TabsTrigger>
              <TabsTrigger value="structure">
                {t('properties:byStructure')}
              </TabsTrigger>
              <TabsTrigger value="info">
                {t('properties:information')}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="rooms">
              <RoomWorkspace scope={{ kind: 'property', propertyId: id }} />
            </TabsContent>
            <TabsContent value="structure">
              <PropertyStructureWorkspace
                key={`${actor?.id}:${actor?.accessVersion}:${id}`}
                propertyId={id}
              />
            </TabsContent>
            <TabsContent value="info">
              <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
                <HierarchyDetailSection
                  title={t('properties:propertyInformation')}
                >
                  <dl className="divide-y">
                    <HierarchyFact label={t('properties:propertyName')}>
                      {snapshot.name}
                    </HierarchyFact>
                    <HierarchyFact label={t('common:address')}>
                      {snapshot.address ?? t('properties:noAddress')}
                    </HierarchyFact>
                    <HierarchyFact label={t('common:description')}>
                      {snapshot.description ?? t('properties:noDescription')}
                    </HierarchyFact>
                  </dl>
                </HierarchyDetailSection>
                <HierarchyDetailSection title={t('properties:overview')}>
                  <dl className="divide-y">
                    <HierarchyFact label={t('properties:propertyCode')}>
                      {snapshot.code}
                    </HierarchyFact>
                    <HierarchyFact label={t('common:status')}>
                      <PropertyStatus status={snapshot.status} />
                    </HierarchyFact>
                  </dl>
                </HierarchyDetailSection>
              </div>
            </TabsContent>
          </Tabs>
          {mode && (
            <PropertyDialog
              initial={snapshot}
              mode={mode}
              close={() => setMode(null)}
              committed={setSnapshot}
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
